import { Inject, Injectable, Optional } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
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
} from '@Cash-Liquidity/kafka-contracts';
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
export class AppService {
  constructor(
    @Optional()
    @Inject('KAFKA_PRODUCER')
    private readonly kafkaClient?: ClientKafka,
  ) {}

  getHello(): string {
    return 'ingestion-service ready';
  }

  ingestRaw(input: RawIngestionEnvelope | RawIngestionPayload): {
    normalizedCount: number;
    transactions: CanonicalTransaction[];
  } {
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

    for (const tx of transactions) {
      const eventId = `evt-${tx.transactionId}-${Date.now()}`;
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

    return { normalizedCount: transactions.length, transactions };
  }
}
