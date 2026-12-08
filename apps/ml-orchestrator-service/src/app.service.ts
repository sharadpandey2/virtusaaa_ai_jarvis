import { Inject, Injectable, Optional } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
import {
  KAFKA_TOPICS,
  type AnomalyScoredEvent,
  type CanonicalTransaction,
} from '@Cash-Liquidity/kafka-contracts';

export interface NormalizedTxEnvelope {
  payload?: CanonicalTransaction;
}

@Injectable()
export class AppService {
  constructor(
    @Optional()
    @Inject('KAFKA_PRODUCER')
    private readonly kafkaClient?: ClientKafka,
  ) {}

  getHello(): string {
    return 'ml-orchestrator-service ready';
  }

  async scoreTransactionAnomaly(
    input: NormalizedTxEnvelope | CanonicalTransaction,
  ): Promise<AnomalyScoredEvent> {
    const tx = 'payload' in input && input.payload ? input.payload : (input as CanonicalTransaction);
    const mlBaseUrl = process.env.ML_WORKERS_URL ?? 'http://localhost:8081';

    let scored: AnomalyScoredEvent | null = null;
    try {
      const response = await fetch(`${mlBaseUrl}/predict/anomaly`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity_id: tx.entityId,
          transactions: [
            {
              transaction_id: tx.transactionId,
              amount: tx.amount,
              velocity_1h: 1.0,
              counterparty_risk: tx.counterparty ? 0.15 : 0.65,
              hour_of_day: 12,
            },
          ],
        }),
      });
      if (response.ok) {
        const body = (await response.json()) as {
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
        }
      }
    } catch {
      // Fall back to deterministic rule scoring if ml-workers is unreachable.
    }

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

    this.kafkaClient?.emit(KAFKA_TOPICS.ML_ANOMALY_SCORED, scored);
    return scored;
  }

  async runLiquidityForecast(payload: Record<string, unknown>) {
    const mlBaseUrl = process.env.ML_WORKERS_URL ?? 'http://localhost:8081';
    const response = await fetch(`${mlBaseUrl}/predict/liquidity-forecast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(`ml-workers forecast failed: ${response.status}`);
    }
    const forecast = await response.json();
    this.kafkaClient?.emit(KAFKA_TOPICS.ML_LIQUIDITY_FORECAST, forecast);
    return forecast;
  }
}
