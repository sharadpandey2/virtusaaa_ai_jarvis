import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  KAFKA_TOPICS,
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
  handleNormalizedTransaction(
    @Payload() data: NormalizedTxEnvelope | CanonicalTransaction,
  ) {
    return this.appService.scoreTransactionAnomaly(data);
  }

  @MessagePattern('ml.forecast.request')
  handleForecastRequest(@Payload() data: Record<string, unknown>) {
    return this.appService.runLiquidityForecast(data);
  }
}
