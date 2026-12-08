import { Inject, Injectable, Optional } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
import {
  KAFKA_TOPICS,
  type CanonicalTransaction,
} from '@Cash-Liquidity/kafka-contracts';

export interface NormalizedTxEnvelope {
  correlationId?: string;
  payload?: CanonicalTransaction;
}

export interface MatchResult {
  matchId: string;
  transactionId: string;
  entityId: string;
  amount: number;
  status: 'MATCHED' | 'PARTIAL' | 'UNMATCHED';
  confidence: number;
}

@Injectable()
export class AppService {
  constructor(
    @Optional()
    @Inject('KAFKA_PRODUCER')
    private readonly kafkaClient?: ClientKafka,
  ) {}

  getHello(): string {
    return 'matching-engine-service ready';
  }

  reconcile(input: NormalizedTxEnvelope | CanonicalTransaction): MatchResult {
    const tx = 'payload' in input && input.payload ? input.payload : (input as CanonicalTransaction);
    const hasCounterparty = Boolean(tx.counterparty);
    const isHighValueDebit = tx.direction === 'DEBIT' && tx.amount >= 500_000;

    let status: MatchResult['status'] = 'MATCHED';
    let confidence = 0.96;

    if (isHighValueDebit && !hasCounterparty) {
      status = 'UNMATCHED';
      confidence = 0.35;
    } else if (!hasCounterparty && tx.amount >= 50_000) {
      status = 'PARTIAL';
      confidence = 0.72;
    }

    const result: MatchResult = {
      matchId: `match-${tx.transactionId}`,
      transactionId: tx.transactionId,
      entityId: tx.entityId,
      amount: tx.amount,
      status,
      confidence,
    };

    this.kafkaClient?.emit(KAFKA_TOPICS.MATCHING_RESULTS, result);
    return result;
  }
}
