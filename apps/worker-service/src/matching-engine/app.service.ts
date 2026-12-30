import { Inject, Injectable, Optional, type OnModuleDestroy } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
import { Pool } from 'pg';
import {
  CanonicalTransactionSchema,
  KAFKA_TOPICS,
  type CanonicalTransaction,
} from '@Cash-Liquidity/contracts';
import {
  DEFAULT_MATCH_RULES,
  findBestMatch,
  type LedgerReference,
  type MatchRule,
  type MatchStatus,
  type MatchTransaction,
} from './matcher.js';

export interface NormalizedTxEnvelope {
  correlationId?: string;
  payload?: CanonicalTransaction;
}

export interface MatchResult {
  matchId: string;
  transactionId: string;
  entityId: string;
  amount: number;
  status: MatchStatus;
  confidence: number;
  matchedReference?: string | null;
  ruleId?: string | null;
}

export interface ReconcileBatchResult {
  processed: number;
  matched: number;
  partial: number;
  unmatched: number;
  results: MatchResult[];
}

@Injectable()
export class AppService implements OnModuleDestroy {
  private pool: Pool | null = null;

  constructor(
    @Optional()
    @Inject('KAFKA_PRODUCER')
    private readonly kafkaClient?: ClientKafka,
  ) {}

  private getPool(): Pool {
    if (!process.env.DATABASE_URL) {
      throw new Error('[matching-engine] DATABASE_URL is not set; cannot match against the ledger.');
    }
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

  getHello(): string {
    return 'matching-engine-service ready';
  }

  private async loadRules(client: import('pg').PoolClient): Promise<MatchRule[]> {
    const result = await client.query(
      `SELECT rule_id, name, match_type, priority, amount_tolerance,
              date_tolerance_days, minimum_confidence
       FROM match_rules
       WHERE is_active = true
       ORDER BY priority ASC, id ASC`,
    );
    if (result.rows.length === 0) return DEFAULT_MATCH_RULES;
    return result.rows.map((row) => ({
      ruleId: String(row.rule_id),
      name: String(row.name),
      matchType: String(row.match_type),
      priority: Number(row.priority),
      amountTolerance: Number(row.amount_tolerance),
      dateToleranceDays: Number(row.date_tolerance_days),
      minimumConfidence: Number(row.minimum_confidence),
    }));
  }

  private transactionFromRow(row: Record<string, unknown>): MatchTransaction {
    const parsed = CanonicalTransactionSchema.safeParse({
      transactionId: row.transaction_id,
      entityId: row.entity_id,
      accountId: row.account_id,
      amount: Number(row.amount),
      currency: row.currency,
      direction: row.direction,
      valueDate: row.value_date,
      counterparty: row.counterparty ?? undefined,
      sourceFormat: 'JSON',
    });
    if (!parsed.success) {
      throw new Error(
        `[matching-engine] invalid transaction ${String(row.transaction_id)}: ${parsed.error.issues[0]?.message ?? 'bad payload'}`,
      );
    }
    return parsed.data;
  }

  private parseTransactionCandidate(value: Record<string, unknown>): MatchTransaction {
    if (typeof value.transactionId === 'string') {
      const parsed = CanonicalTransactionSchema.safeParse({
        ...value,
        sourceFormat: value.sourceFormat ?? 'JSON',
      });
      if (!parsed.success) {
        throw new Error(
          `[matching-engine] invalid transaction ${value.transactionId}: ${parsed.error.issues[0]?.message ?? 'bad payload'}`,
        );
      }
      return parsed.data;
    }
    return this.transactionFromRow(value);
  }

  /**
   * Match one transaction against open ledger reference entries and save the
   * result. The reference row update and the match insert share one locked
   * transaction, so two workers cannot consume the same reference entry.
   */
  async reconcile(
    input: NormalizedTxEnvelope | CanonicalTransaction | MatchTransaction,
  ): Promise<MatchResult> {
    const tx: MatchTransaction =
      'payload' in input && input.payload ? input.payload : (input as MatchTransaction);
    const client = await this.getPool().connect();
    let result: MatchResult;

    try {
      await client.query('BEGIN');

      const existing = await client.query(
        `SELECT match_id, matched_reference, status, confidence
         FROM reconciliation_matches
         WHERE transaction_id = $1 AND status = 'MATCHED'
         ORDER BY id DESC
         LIMIT 1
         FOR UPDATE`,
        [tx.transactionId],
      );
      const alreadyMatched = existing.rows[0];
      if (alreadyMatched) {
        await client.query('COMMIT');
        result = {
          matchId: String(alreadyMatched.match_id),
          transactionId: tx.transactionId,
          entityId: tx.entityId,
          amount: tx.amount,
          status: 'MATCHED',
          confidence: Number(alreadyMatched.confidence),
          matchedReference: alreadyMatched.matched_reference
            ? String(alreadyMatched.matched_reference)
            : null,
          ruleId: null,
        };
      } else {
        const rules = await this.loadRules(client);
        const referencesResult = await client.query(
          `SELECT reference_id, entity_id, account_id, amount, currency, direction,
                  value_date, counterparty, reference
           FROM reference_entries
           WHERE entity_id = $1
             AND currency = $2
             AND direction = $3
             AND status = 'OPEN'
             AND (account_id IS NULL OR account_id = $4)
           ORDER BY id ASC
           LIMIT 500
           FOR UPDATE SKIP LOCKED`,
          [tx.entityId, tx.currency, tx.direction, tx.accountId],
        );
        const references: LedgerReference[] = referencesResult.rows.map((row) => ({
          referenceId: String(row.reference_id),
          entityId: String(row.entity_id),
          accountId: row.account_id == null ? null : String(row.account_id),
          amount: Number(row.amount),
          currency: String(row.currency),
          direction: row.direction === 'CREDIT' ? 'CREDIT' : 'DEBIT',
          valueDate: String(row.value_date),
          counterparty: row.counterparty == null ? null : String(row.counterparty),
          reference: row.reference == null ? null : String(row.reference),
        }));

        const best = findBestMatch(tx, references, rules);
        const status: MatchStatus = best?.status ?? 'UNMATCHED';
        const confidence = best?.confidence ?? 0;

        if (best && status === 'MATCHED') {
          const consumed = await client.query(
            `UPDATE reference_entries
             SET status = 'MATCHED', updated_at = now()
             WHERE reference_id = $1 AND status = 'OPEN'
             RETURNING reference_id`,
            [best.referenceId],
          );
          if ((consumed.rowCount ?? 0) === 0) {
            throw new Error(
              `[matching-engine] reference ${best.referenceId} is no longer open; retry the transaction`,
            );
          }
        }

        const matchId = `match-${tx.transactionId}`;
        await client.query(
          `INSERT INTO reconciliation_matches
             (match_id, transaction_id, matched_reference, status, confidence)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (match_id) DO UPDATE SET
             matched_reference = EXCLUDED.matched_reference,
             status = EXCLUDED.status,
             confidence = EXCLUDED.confidence`,
          [
            matchId,
            tx.transactionId,
            best && status === 'MATCHED' ? best.referenceId : null,
            status,
            confidence,
          ],
        );
        await client.query('COMMIT');
        result = {
          matchId,
          transactionId: tx.transactionId,
          entityId: tx.entityId,
          amount: tx.amount,
          status,
          confidence,
          matchedReference: best && status === 'MATCHED' ? best.referenceId : null,
          ruleId: best?.ruleId ?? null,
        };
      }
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      console.error(
        `[matching-engine] could not match transaction ${tx.transactionId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    } finally {
      client.release();
    }

    this.kafkaClient?.emit(KAFKA_TOPICS.MATCHING_RESULTS, result);
    return result;
  }

  /**
   * Handler for the "reconcile" background job. It matches the transaction in
   * the job data when present, or the recent transactions without a MATCHED
   * result when the job data has no transaction.
   */
  async reconcileBatch(data: Record<string, unknown> = {}): Promise<ReconcileBatchResult | MatchResult> {
    const candidate =
      (data.transaction as Record<string, unknown> | undefined) ??
      (data.payload as Record<string, unknown> | undefined) ??
      (typeof data.transactionId === 'string' ? data : undefined);

    if (candidate) {
      return this.reconcile(this.parseTransactionCandidate(candidate));
    }

    const limit = Math.min(Math.max(Number(data.limit ?? 50) || 50, 1), 200);
    const pending = await this.getPool().query(
      `SELECT ct.transaction_id, ct.entity_id, ct.account_id, ct.amount,
              ct.currency, ct.direction, ct.value_date, ct.counterparty
       FROM cash_transactions ct
       WHERE NOT EXISTS (
         SELECT 1 FROM reconciliation_matches m
         WHERE m.transaction_id = ct.transaction_id AND m.status = 'MATCHED'
       )
       ORDER BY ct.id DESC
       LIMIT $1`,
      [limit],
    );

    const results: MatchResult[] = [];
    for (const row of pending.rows) {
      results.push(await this.reconcile(this.transactionFromRow(row)));
    }
    return {
      processed: results.length,
      matched: results.filter((item) => item.status === 'MATCHED').length,
      partial: results.filter((item) => item.status === 'PARTIAL').length,
      unmatched: results.filter((item) => item.status === 'UNMATCHED').length,
      results,
    };
  }
}
