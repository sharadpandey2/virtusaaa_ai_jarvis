import { Inject, Injectable, Optional, type OnModuleDestroy } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
import {
  KAFKA_TOPICS,
  type AnomalyScoredEvent,
  type CanonicalTransaction,
} from '@Cash-Liquidity/kafka-contracts';
import neo4j, { type Driver } from 'neo4j-driver';

export interface NormalizedTxEnvelope {
  payload?: CanonicalTransaction;
}

@Injectable()
export class AppService implements OnModuleDestroy {
  private driver: Driver | null = null;

  constructor(
    @Optional()
    @Inject('KAFKA_PRODUCER')
    private readonly kafkaClient?: ClientKafka,
  ) {}

  private getDriver(): Driver | null {
    if (!process.env.NEO4J_URI) return null;
    if (!this.driver) {
      this.driver = neo4j.driver(
        process.env.NEO4J_URI,
        neo4j.auth.basic(
          process.env.NEO4J_USER ?? 'neo4j',
          process.env.NEO4J_PASSWORD ?? 'password',
        ),
      );
    }
    return this.driver;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.driver) {
      await this.driver.close();
      this.driver = null;
    }
  }

  getHello(): string {
    return 'graph-correlation-service ready';
  }

  async correlateTransaction(
    input: NormalizedTxEnvelope | CanonicalTransaction,
  ): Promise<{ persistedToNeo4j: boolean; alertTriggered: boolean }> {
    const tx = 'payload' in input && input.payload ? input.payload : (input as CanonicalTransaction);
    let persisted = false;

    const driver = this.getDriver();
    if (driver) {
      const session = driver.session();
      try {
        await session.run(
          `MERGE (e:Entity {id: $entityId})
           MERGE (a:Account {id: $accountId})
           MERGE (e)-[:OWNS]->(a)
           MERGE (t:Transaction {id: $txId})
           SET t.amount = $amount, t.currency = $currency, t.direction = $direction
           MERGE (a)-[:POSTED]->(t)`,
          {
            entityId: tx.entityId,
            accountId: tx.accountId,
            txId: tx.transactionId,
            amount: tx.amount,
            currency: tx.currency,
            direction: tx.direction,
          },
        );
        persisted = true;
      } catch {
        persisted = false;
      } finally {
        await session.close();
      }
    }

    const alertTriggered = tx.amount >= 1_000_000;
    if (alertTriggered) {
      this.kafkaClient?.emit(KAFKA_TOPICS.GRAPH_CORRELATION_ALERTS, {
        entityId: tx.entityId,
        transactionId: tx.transactionId,
        pattern: 'HIGH_VALUE_CORRIDOR_CONCENTRATION',
        severity: 'HIGH',
      });
    }

    return { persistedToNeo4j: persisted, alertTriggered };
  }

  correlateAnomaly(event: AnomalyScoredEvent) {
    if (event.isAnomaly || event.normalizedRisk >= 0.75) {
      this.kafkaClient?.emit(KAFKA_TOPICS.GRAPH_CORRELATION_ALERTS, {
        entityId: event.entityId,
        transactionId: event.transactionId,
        pattern: 'ANOMALOUS_NODE_CLUSTER',
        severity: 'CRITICAL',
      });
      return { escalated: true };
    }
    return { escalated: false };
  }
}
