import { Body, Controller, Get, Post, Sse, UseGuards, type MessageEvent } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '@Cash-Liquidity/contracts';
import type { Observable } from 'rxjs';
import { AppService } from './app.service.js';
import { WsAuthGuard } from './auth.guard.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  health() {
    return this.appService.getHealth();
  }

  @UseGuards(WsAuthGuard)
  @Sse('stream/alerts')
  streamAlerts(): Observable<MessageEvent> {
    return this.appService.subscribe('alerts');
  }

  @UseGuards(WsAuthGuard)
  @Sse('stream/balances')
  streamBalances(): Observable<MessageEvent> {
    return this.appService.subscribe('balances');
  }

  @UseGuards(WsAuthGuard)
  @Post('stream/publish')
  publish(@Body() body: { channel: 'alerts' | 'balances' | 'transactions'; payload: unknown }) {
    return this.appService.publish(body.channel, body.payload);
  }

  @EventPattern(KAFKA_TOPICS.ALERT_CASES_CREATED)
  onAlertCase(@Payload() message: unknown) {
    return this.appService.publish('alerts', message);
  }

  @EventPattern(KAFKA_TOPICS.REALTIME_NOTIFICATIONS)
  onNotification(@Payload() message: unknown) {
    return this.appService.publish('balances', message);
  }

  @EventPattern(KAFKA_TOPICS.TRANSACTIONS_NORMALIZED)
  onTransaction(@Payload() message: unknown) {
    return this.appService.publish('transactions', message);
  }
}
