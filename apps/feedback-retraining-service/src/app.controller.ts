import { Body, Controller, Get, Post } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  health() {
    return this.appService.getHealth();
  }

  @Post('feedback')
  submitFeedback(@Body() body: unknown) {
    return this.appService.recordFeedback(body);
  }

  @Get('feedback')
  listFeedback() {
    return this.appService.listFeedback();
  }

  @EventPattern(KAFKA_TOPICS.OPERATOR_FEEDBACK)
  handleFeedbackEvent(@Payload() message: unknown) {
    return this.appService.recordFeedback(message);
  }
}
