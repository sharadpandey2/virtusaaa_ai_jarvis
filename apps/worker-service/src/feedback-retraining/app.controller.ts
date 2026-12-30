import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '@Cash-Liquidity/contracts';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @EventPattern(KAFKA_TOPICS.OPERATOR_FEEDBACK)
  handleFeedbackEvent(@Payload() message: unknown) {
    return this.appService.recordFeedback(message);
  }
}
