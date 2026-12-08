import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';
import {
  AppService,
  type RawIngestionEnvelope,
  type RawIngestionPayload,
} from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  getHello(): string {
    return this.appService.getHello();
  }

  @EventPattern(KAFKA_TOPICS.TRANSACTIONS_RAW)
  handleRawTransaction(
    @Payload() data: RawIngestionEnvelope | RawIngestionPayload,
  ) {
    return this.appService.ingestRaw(data);
  }
}
