import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS, type AuditLogEvent } from '@Cash-Liquidity/kafka-contracts';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  getHello(): string {
    return this.appService.getHello();
  }

  @EventPattern(KAFKA_TOPICS.AUDIT_EVENTS)
  handleAuditEvent(@Payload() data: AuditLogEvent) {
    return this.appService.recordAuditEvent(data);
  }
}
