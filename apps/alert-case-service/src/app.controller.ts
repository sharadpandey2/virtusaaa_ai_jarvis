import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import {
  KAFKA_TOPICS,
  type AnomalyScoredEvent,
} from '@Cash-Liquidity/kafka-contracts';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  getHello(): string {
    return this.appService.getHello();
  }

  @EventPattern(KAFKA_TOPICS.ML_ANOMALY_SCORED)
  handleAnomaly(@Payload() data: AnomalyScoredEvent) {
    return this.appService.createCaseFromAnomaly(data);
  }

  @EventPattern(KAFKA_TOPICS.GRAPH_CORRELATION_ALERTS)
  handleGraphAlert(
    @Payload()
    data: {
      entityId: string;
      transactionId: string;
      pattern: string;
      severity?: 'HIGH' | 'CRITICAL';
    },
  ) {
    return this.appService.createCaseFromGraphAlert(data);
  }

  @EventPattern(KAFKA_TOPICS.MATCHING_RESULTS)
  handleMatchResult(
    @Payload()
    data: {
      matchId: string;
      transactionId: string;
      entityId: string;
      amount: number;
      status: string;
    },
  ) {
    return this.appService.createCaseFromUnmatched(data);
  }
}
