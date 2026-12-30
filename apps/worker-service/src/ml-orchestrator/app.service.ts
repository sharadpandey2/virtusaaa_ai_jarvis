import { Inject, Injectable, Optional, type OnModuleDestroy } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
import { createHash, randomBytes } from 'node:crypto';
import { Pool } from 'pg';
import {
  KAFKA_TOPICS,
  type AnomalyScoredEvent,
  type CanonicalTransaction,
} from '@Cash-Liquidity/contracts';

export interface NormalizedTxEnvelope {
  payload?: CanonicalTransaction;
}

interface AnomalyFeatures {
  transaction_id: string;
  amount: number;
  velocity_1h: number;
  counterparty_risk: number;
  hour_of_day: number;
  cross_border: boolean;
}

type ScoringKind = 'ANOMALY' | 'LIQUIDITY_FORECAST';

const ANOMALY_THRESHOLD_KEY = 'anomaly_threshold';
const DEFAULT_ANOMALY_THRESHOLD = 0.7;

@Injectable()
export class AppService implements OnModuleDestroy {
  private pool: Pool | null = null;
  private warned = false;
  private readonly modelIds = new Map<string, number | null>();

  constructor(
    @Optional()
    @Inject('KAFKA_PRODUCER')
    private readonly kafkaClient?: ClientKafka,
  ) {}

  private getPool(): Pool | null {
    if (!process.env.DATABASE_URL) return null;
    if (!this.pool) {
      this.pool = new Pool({ connectionString: process.env.DATABASE_URL });
    }
    return this.pool;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }

  private warn(message: string, error: unknown): void {
    if (!this.warned) {
      this.warned = true;
      console.warn(
        `[ml-orchestrator] ${message}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async persist(scored: AnomalyScoredEvent): Promise<void> {
    const pool = this.getPool();
    if (!pool) return;
    try {
      await pool.query(
        `INSERT INTO anomaly_assessments
           (transaction_id, entity_id, is_anomaly, anomaly_score, normalized_risk, reason_codes)
         SELECT $1, $2, $3, $4, $5, $6
         WHERE NOT EXISTS (
           SELECT 1 FROM anomaly_assessments WHERE transaction_id = $1 AND entity_id = $2
         )`,
        [
          scored.transactionId,
          scored.entityId,
          scored.isAnomaly,
          scored.normalizedRisk,
          scored.normalizedRisk,
          JSON.stringify(scored.reasonCodes),
        ],
      );
    } catch (error) {
      console.error(
        `[ml-orchestrator] could not save anomaly score for tx=${scored.transactionId} to Postgres: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  private async getAnomalyThreshold(): Promise<number> {
    const pool = this.getPool();
    if (!pool) return DEFAULT_ANOMALY_THRESHOLD;
    try {
      const result = await pool.query(
        'SELECT value FROM model_thresholds WHERE key = $1',
        [ANOMALY_THRESHOLD_KEY],
      );
      const value = Number(result.rows[0]?.value);
      return Number.isFinite(value) ? value : DEFAULT_ANOMALY_THRESHOLD;
    } catch {
      return DEFAULT_ANOMALY_THRESHOLD;
    }
  }

  /** Register the ML model row (once per process) and return its id. */
  private async ensureModel(
    name: string,
    kind: ScoringKind,
    version: string,
    framework: string,
  ): Promise<number | null> {
    const pool = this.getPool();
    if (!pool) return null;
    const cacheKey = `${name}:${version}`;
    if (this.modelIds.has(cacheKey)) return this.modelIds.get(cacheKey) ?? null;
    try {
      const result = await pool.query(
        `INSERT INTO ml_models (name, version, kind, framework, is_active)
         VALUES ($1, $2, $3, $4, true)
         ON CONFLICT (name, version) DO UPDATE SET is_active = true
         RETURNING id`,
        [name, version, kind, framework],
      );
      const id = Number(result.rows[0]?.id);
      if (!Number.isFinite(id)) return null;
      this.modelIds.set(cacheKey, id);
      return id;
    } catch (error) {
      this.warn('could not register model in ml_models', error);
      return null;
    }
  }

  private async logScoringRun(entry: {
    kind: ScoringKind;
    modelName: string;
    modelFramework: string;
    entityId?: string;
    transactionId?: string;
    accountId?: string;
    input: Record<string, unknown>;
    output: Record<string, unknown>;
    fallbackUsed: boolean;
    latencyMs: number;
    errorMessage?: string;
  }): Promise<void> {
    const pool = this.getPool();
    if (!pool) return;
    try {
      const modelId = await this.ensureModel(
        entry.modelName,
        entry.kind,
        '1.0.0',
        entry.modelFramework,
      );
      const runId = `run-${Date.now()}-${randomBytes(3).toString('hex')}`;
      const inputHash = createHash('sha256')
        .update(JSON.stringify(entry.input))
        .digest('hex');
      await pool.query(
        `INSERT INTO ml_scoring_runs
           (run_id, model_id, service, kind, entity_id, transaction_id, account_id,
            input_hash, output, fallback_used, latency_ms, error_message)
         VALUES ($1, $2, 'ml-orchestrator-service', $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          runId,
          modelId,
          entry.kind,
          entry.entityId ?? null,
          entry.transactionId ?? null,
          entry.accountId ?? null,
          inputHash,
          JSON.stringify(entry.output),
          entry.fallbackUsed,
          entry.latencyMs,
          entry.errorMessage ?? null,
        ],
      );
    } catch (error) {
      this.warn('could not log scoring run to ml_scoring_runs', error);
    }
  }

  /** Build model features from the transaction and recent Postgres history. */
  private async buildFeatures(tx: CanonicalTransaction): Promise<AnomalyFeatures> {
    let velocity1h = 1;
    const pool = this.getPool();
    if (pool) {
      try {
        const result = await pool.query(
          `SELECT COUNT(*)::int AS count
           FROM cash_transactions
           WHERE entity_id = $1 AND account_id = $2
             AND created_at >= now() - interval '1 hour'`,
          [tx.entityId, tx.accountId],
        );
        const count = Number(result.rows[0]?.count);
        if (Number.isFinite(count)) velocity1h = Math.max(1, count);
      } catch (error) {
        this.warn('could not read transaction velocity from Postgres', error);
      }
    }

    const accountCurrency = /-([A-Z]{3})-/.exec(tx.accountId)?.[1];
    const crossBorder =
      Boolean(tx.counterparty) &&
      accountCurrency !== undefined &&
      accountCurrency !== tx.currency;

    return {
      transaction_id: tx.transactionId,
      amount: tx.amount,
      velocity_1h: velocity1h,
      counterparty_risk: tx.counterparty ? 0.15 : 0.65,
      hour_of_day: new Date().getUTCHours(),
      cross_border: crossBorder,
    };
  }

  getHello(): string {
    return 'ml-orchestrator-service ready';
  }

  async scoreTransactionAnomaly(
    input: NormalizedTxEnvelope | CanonicalTransaction,
  ): Promise<AnomalyScoredEvent> {
    const tx = 'payload' in input && input.payload ? input.payload : (input as CanonicalTransaction);
    const mlBaseUrl = process.env.ML_WORKERS_URL ?? 'http://localhost:8081';
    const startedAt = Date.now();
    const features = await this.buildFeatures(tx);

    let scored: AnomalyScoredEvent | null = null;
    let modelName = 'isolation_forest-fallback';
    let modelFramework = 'rule-based';
    let errorMessage: string | undefined;
    try {
      const response = await fetch(`${mlBaseUrl}/predict/anomaly`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity_id: tx.entityId,
          transactions: [features],
        }),
      });
      if (response.ok) {
        const body = (await response.json()) as {
          model?: string;
          results?: Array<{
            is_anomaly: boolean;
            normalized_risk: number;
            reason_codes: string[];
          }>;
        };
        const first = body.results?.[0];
        if (first) {
          scored = {
            entityId: tx.entityId,
            transactionId: tx.transactionId,
            isAnomaly: first.is_anomaly,
            normalizedRisk: first.normalized_risk,
            reasonCodes: first.reason_codes,
          };
          modelName = body.model ?? 'isolation_forest';
          modelFramework = 'scikit-learn';
        }
      } else {
        errorMessage = `ml-workers returned ${response.status}`;
      }
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
    }

    const fallbackUsed = !scored;
    if (!scored) {
      const isSpike = tx.amount >= 500_000;
      scored = {
        entityId: tx.entityId,
        transactionId: tx.transactionId,
        isAnomaly: isSpike,
        normalizedRisk: isSpike ? 0.85 : 0.15,
        reasonCodes: isSpike ? ['HIGH_AMOUNT_FALLBACK'] : [],
      };
    }

    const threshold = await this.getAnomalyThreshold();
    scored.isAnomaly = scored.normalizedRisk >= threshold;
    if (scored.isAnomaly && scored.reasonCodes.length === 0) {
      scored.reasonCodes = ['RISK_ABOVE_THRESHOLD'];
    }

    await this.persist(scored);
    await this.logScoringRun({
      kind: 'ANOMALY',
      modelName,
      modelFramework,
      entityId: tx.entityId,
      transactionId: tx.transactionId,
      accountId: tx.accountId,
      input: { features, threshold },
      output: { ...scored, threshold, fallbackUsed },
      fallbackUsed,
      latencyMs: Date.now() - startedAt,
      errorMessage,
    });
    this.kafkaClient?.emit(KAFKA_TOPICS.ML_ANOMALY_SCORED, scored);
    return scored;
  }

  async runLiquidityForecast(payload: Record<string, unknown>) {
    const mlBaseUrl = process.env.ML_WORKERS_URL ?? 'http://localhost:8081';
    const startedAt = Date.now();
    try {
      const response = await fetch(`${mlBaseUrl}/predict/liquidity-forecast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`ml-workers forecast failed: ${response.status}`);
      }
      const forecast = (await response.json()) as Record<string, unknown>;
      await this.logScoringRun({
        kind: 'LIQUIDITY_FORECAST',
        modelName: typeof forecast.model === 'string' ? forecast.model : 'gbdt_quantile_forecaster',
        modelFramework: 'scikit-learn',
        accountId: typeof payload.account_id === 'string' ? payload.account_id : undefined,
        input: payload,
        output: forecast,
        fallbackUsed: forecast.model === 'fallback_baseline_forecaster',
        latencyMs: Date.now() - startedAt,
      });
      this.kafkaClient?.emit(KAFKA_TOPICS.ML_LIQUIDITY_FORECAST, forecast);
      return forecast;
    } catch (error) {
      await this.logScoringRun({
        kind: 'LIQUIDITY_FORECAST',
        modelName: 'gbdt_quantile_forecaster',
        modelFramework: 'scikit-learn',
        accountId: typeof payload.account_id === 'string' ? payload.account_id : undefined,
        input: payload,
        output: {},
        fallbackUsed: true,
        latencyMs: Date.now() - startedAt,
        errorMessage: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }
}
