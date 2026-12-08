import { Inject, Injectable, Optional, type OnModuleDestroy } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
import {
  KAFKA_TOPICS,
  type AnomalyScoredEvent,
} from '@Cash-Liquidity/kafka-contracts';
import { Pool } from 'pg';

export interface AlertCaseRecord {
  caseId: string;
  entityId: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: string;
  summary: string;
  metadata: Record<string, unknown>;
}

@Injectable()
export class AppService implements OnModuleDestroy {
  private pool: Pool | null = null;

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

  getHello(): string {
    return 'alert-case-service ready';
  }

  private async persistCase(record: AlertCaseRecord): Promise<void> {
    const pool = this.getPool();
    if (!pool) return;
    try {
      await pool.query(
        `INSERT INTO alert_cases (case_id, entity_id, severity, category, status, summary, metadata)
         VALUES ($1, $2, $3, $4, 'OPEN', $5, $6)
         ON CONFLICT (case_id) DO NOTHING`,
        [
          record.caseId,
          record.entityId,
          record.severity,
          record.category,
          record.summary,
          JSON.stringify(record.metadata),
        ],
      );
    } catch {
      // Allow Kafka workflow to proceed if Postgres is temporarily unreachable.
    }
  }

  async createCaseFromAnomaly(event: AnomalyScoredEvent) {
    if (!event.isAnomaly && event.normalizedRisk < 0.75) {
      return { created: false };
    }
    const record: AlertCaseRecord = {
      caseId: `case-anom-${event.transactionId}`,
      entityId: event.entityId,
      severity: event.normalizedRisk >= 0.9 ? 'CRITICAL' : 'HIGH',
      category: 'ANOMALY_DETECTION',
      summary: `Anomaly risk ${event.normalizedRisk} on transaction ${event.transactionId}`,
      metadata: { ...event },
    };
    await this.persistCase(record);
    this.kafkaClient?.emit(KAFKA_TOPICS.ALERT_CASES_CREATED, record);
    return { created: true, caseRecord: record };
  }

  async createCaseFromGraphAlert(alert: {
    entityId: string;
    transactionId: string;
    pattern: string;
    severity?: 'HIGH' | 'CRITICAL';
  }) {
    const record: AlertCaseRecord = {
      caseId: `case-graph-${alert.transactionId}`,
      entityId: alert.entityId,
      severity: alert.severity ?? 'HIGH',
      category: 'GRAPH_CORRELATION',
      summary: `Graph pattern ${alert.pattern} detected for ${alert.transactionId}`,
      metadata: { ...alert },
    };
    await this.persistCase(record);
    this.kafkaClient?.emit(KAFKA_TOPICS.ALERT_CASES_CREATED, record);
    return { created: true, caseRecord: record };
  }

  async createCaseFromUnmatched(match: {
    matchId: string;
    transactionId: string;
    entityId: string;
    amount: number;
    status: string;
  }) {
    if (match.status !== 'UNMATCHED') {
      return { created: false };
    }
    const record: AlertCaseRecord = {
      caseId: `case-recon-${match.transactionId}`,
      entityId: match.entityId,
      severity: match.amount >= 500_000 ? 'HIGH' : 'MEDIUM',
      category: 'RECONCILIATION_BREAK',
      summary: `Unmatched transaction ${match.transactionId} (${match.amount})`,
      metadata: { ...match },
    };
    await this.persistCase(record);
    this.kafkaClient?.emit(KAFKA_TOPICS.ALERT_CASES_CREATED, record);
    return { created: true, caseRecord: record };
  }
}
