import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AppService, type CopilotQueryPayload } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  getHello(): string {
    return this.appService.getHello();
  }

  @MessagePattern('copilot.briefing.query')
  handleBriefingQuery(@Payload() data: CopilotQueryPayload) {
    return this.appService.generateBriefing(data);
  }
}
