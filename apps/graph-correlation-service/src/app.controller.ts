import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import {
  KAFKA_TOPICS,
  type AnomalyScoredEvent,
  type CanonicalTransaction,
} from '@Cash-Liquidity/kafka-contracts';
import { AppService, type NormalizedTxEnvelope } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  getHello(): string {
    return this.appService.getHello();
  }

  @EventPattern(KAFKA_TOPICS.TRANSACTIONS_NORMALIZED)
  handleTransaction(
    @Payload() data: NormalizedTxEnvelope | CanonicalTransaction,
  ) {
    return this.appService.correlateTransaction(data);
  }

  @EventPattern(KAFKA_TOPICS.ML_ANOMALY_SCORED)
  handleAnomaly(@Payload() data: AnomalyScoredEvent) {
    return this.appService.correlateAnomaly(data);
  }
}
