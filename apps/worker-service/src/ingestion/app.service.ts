import { Inject, Injectable, Optional, type OnModuleDestroy } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
import { Pool } from 'pg';
import {
  parseCamt053,
  parseErpTmsRecord,
  parseFixMessage,
  parseFpml,
  parseMt940,
} from '@Cash-Liquidity/financial-parsers';
import {
  CanonicalTransactionSchema,
  KAFKA_TOPICS,
  type CanonicalTransaction,
} from '@Cash-Liquidity/contracts';
import { computeAuditChainHash, encryptSecret } from '@Cash-Liquidity/security-vault';

export interface RawIngestionPayload {
  entityId: string;
  format: 'ISO20022_CAMT053' | 'SWIFT_MT940' | 'FIX' | 'FPML' | 'ERP_TMS' | 'JSON';
  rawContent?: string;
  transaction?: Record<string, unknown>;
}

export interface RawIngestionEnvelope {
  eventId?: string;
  correlationId?: string;
  payload?: RawIngestionPayload;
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
      throw new Error('[ingestion] DATABASE_URL is not set; cannot persist transactions.');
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
    return 'ingestion-service ready';
  }

  /**
   * Save the transaction and its ingestion event in one transaction. Errors
   * are logged and rethrown so the consumer does not emit a normalized event
   * for data that was not saved.
   */
  private async persist(
    tx: CanonicalTransaction,
    eventId: string,
    correlationId: string,
  ): Promise<void> {
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO cash_transactions
           (transaction_id, entity_id, account_id, amount, currency, direction, value_date, counterparty, source_format)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (transaction_id) DO NOTHING`,
        [
          tx.transactionId,
          tx.entityId,
          tx.accountId,
          tx.amount,
          tx.currency,
          tx.direction,
          tx.valueDate,
          tx.counterparty ?? null,
          tx.sourceFormat,
        ],
      );
      await client.query(
        `INSERT INTO ingestion_events
           (event_id, transaction_id, entity_id, correlation_id, topic, normalized_payload, amount, currency, direction, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'EMITTED')
         ON CONFLICT (event_id) DO NOTHING`,
        [
          eventId,
          tx.transactionId,
          tx.entityId,
          correlationId,
          KAFKA_TOPICS.TRANSACTIONS_NORMALIZED,
          JSON.stringify(tx),
          tx.amount,
          tx.currency,
          tx.direction,
        ],
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      console.error(
        `[ingestion] could not save transaction ${tx.transactionId} to Postgres: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    } finally {
      client.release();
    }
  }

  async ingestRaw(input: RawIngestionEnvelope | RawIngestionPayload): Promise<{
    normalizedCount: number;
    transactions: CanonicalTransaction[];
  }> {
    const envelope = 'payload' in input && input.payload ? input : { payload: input as RawIngestionPayload };
    const payload = envelope.payload;
    if (!payload) {
      throw new Error('Missing ingestion payload');
    }

    const correlationId = envelope.correlationId ?? `corr-${Date.now()}`;
    let transactions: CanonicalTransaction[] = [];

    if (payload.format === 'ISO20022_CAMT053' && payload.rawContent) {
      transactions = parseCamt053(payload.rawContent, payload.entityId);
    } else if (payload.format === 'SWIFT_MT940' && payload.rawContent) {
      transactions = parseMt940(payload.rawContent, payload.entityId);
    } else if (payload.format === 'FIX' && payload.rawContent) {
      transactions = parseFixMessage(payload.rawContent, payload.entityId);
    } else if (payload.format === 'FPML' && payload.rawContent) {
      transactions = parseFpml(payload.rawContent, payload.entityId);
    } else if (payload.format === 'ERP_TMS' && payload.rawContent) {
      transactions = parseErpTmsRecord(payload.rawContent, payload.entityId);
    } else if (payload.transaction) {
      transactions = [
        CanonicalTransactionSchema.parse({
          ...payload.transaction,
          entityId: payload.entityId,
          sourceFormat: 'JSON',
        }),
      ];
    }

    const vaultKey =
      process.env.VAULT_MASTER_KEY ?? 'cash-liquidity-dev-vault-key-32b';
    const encryptedEnvelope = encryptSecret(JSON.stringify(payload), vaultKey);

    const saved: CanonicalTransaction[] = [];
    for (const tx of transactions) {
      const eventId = `evt-${tx.transactionId}-${Date.now()}`;
      await this.persist(tx, eventId, correlationId);
      saved.push(tx);
      this.kafkaClient?.emit(KAFKA_TOPICS.TRANSACTIONS_NORMALIZED, {
        eventId,
        correlationId,
        producerService: 'ingestion',
        occurredAt: new Date().toISOString(),
        payload: tx,
        encryptedPayload: encryptedEnvelope,
      });

      this.kafkaClient?.emit(KAFKA_TOPICS.AUDIT_EVENTS, {
        actorId: 'ingestion-service',
        action: 'TRANSACTION_INGESTED',
        resourceType: 'cash_transaction',
        resourceId: tx.transactionId,
        payloadHash: computeAuditChainHash(tx),
      });
    }

    return { normalizedCount: saved.length, transactions: saved };
  }
}
