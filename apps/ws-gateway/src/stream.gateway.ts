import { Logger, type OnModuleDestroy } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer, type OnGatewayConnection, type OnGatewayInit } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { Subscription } from 'rxjs';
import { AppService, type StreamChannel } from './app.service.js';

const CHANNELS: StreamChannel[] = ['alerts', 'balances', 'transactions'];

@WebSocketGateway({ cors: { origin: true, credentials: true } })
export class StreamGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
  private readonly logger = new Logger(StreamGateway.name);
  private readonly subs: Subscription[] = [];

  @WebSocketServer()
  server!: Server;

  constructor(private readonly appService: AppService) {}

  afterInit() {
    for (const channel of CHANNELS) {
      this.subs.push(
        this.appService.events(channel).subscribe((event) => {
          this.server.to(channel).emit(channel, event);
        }),
      );
    }
  }

  handleConnection(client: Socket) {
    this.logger.debug(`Client connected: ${client.id}`);
  }

  @SubscribeMessage('subscribe')
  subscribe(@ConnectedSocket() client: Socket, @MessageBody() channel: StreamChannel) {
    if (!CHANNELS.includes(channel)) {
      return { ok: false, error: 'unknown channel' };
    }
    void client.join(channel);
    return { ok: true, channel };
  }

  @SubscribeMessage('unsubscribe')
  unsubscribe(@ConnectedSocket() client: Socket, @MessageBody() channel: StreamChannel) {
    if (CHANNELS.includes(channel)) {
      void client.leave(channel);
    }
    return { ok: true };
  }

  onModuleDestroy() {
    this.subs.forEach((s) => s.unsubscribe());
  }
}
