import { Logger, UseGuards, type OnModuleDestroy } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayInit,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { AppService, type StreamChannel } from './app.service.js';
import { WsAuthGuard, type AuthContext } from './auth.guard.js';

const CHANNELS: StreamChannel[] = ['alerts', 'balances', 'transactions'];

type AuthedSocket = Socket & { authContext?: AuthContext };

@WebSocketGateway({
  cors: { origin: process.env.CORS_ORIGIN ?? 'http://localhost:3001', credentials: true },
})
@UseGuards(WsAuthGuard)
export class StreamGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
  private readonly logger = new Logger(StreamGateway.name);
  private readonly subs: Array<{ unsubscribe: () => void }> = [];

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly appService: AppService,
    private readonly authGuard: WsAuthGuard,
  ) {}

  afterInit() {
    for (const channel of CHANNELS) {
      const sub = this.appService.events(channel).subscribe((event) => {
        this.server.to(channel).emit(channel, event);
      });
      this.subs.push(sub);
    }
  }

  async handleConnection(client: AuthedSocket) {
    try {
      const authCtx = await this.authGuard.authenticate(
        (client.handshake?.headers ?? {}) as Record<string, string | string[] | undefined>,
        client.handshake?.auth?.token,
      );
      client.authContext = authCtx;
      this.logger.debug(`Client ${client.id} connected as ${authCtx.userId}`);
    } catch {
      this.logger.warn(`Client ${client.id} rejected: missing or invalid auth`);
      client.disconnect(true);
    }
  }

  @SubscribeMessage('subscribe')
  subscribe(@ConnectedSocket() client: AuthedSocket, @MessageBody() channel: StreamChannel) {
    if (!CHANNELS.includes(channel)) {
      return { ok: false, error: 'unknown channel' };
    }
    void client.join(channel);
    return { ok: true, channel };
  }

  @SubscribeMessage('unsubscribe')
  unsubscribe(@ConnectedSocket() client: AuthedSocket, @MessageBody() channel: StreamChannel) {
    if (CHANNELS.includes(channel)) {
      void client.leave(channel);
    }
    return { ok: true };
  }

  onModuleDestroy() {
    this.subs.forEach((s) => s.unsubscribe());
  }
}
