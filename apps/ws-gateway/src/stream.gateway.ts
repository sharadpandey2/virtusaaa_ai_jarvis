import { Logger, type OnModuleDestroy } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayInit,
} from '@nestjs/websockets';
import { UseGuards } from '@nestjs/common';
import type { Server, Socket } from 'socket.io';
import { AppService, type StreamChannel } from './app.service.js';
import { WsAuthGuard } from './auth.guard.js';
import type { AuthContext } from './auth.guard.js';

const CHANNELS: StreamChannel[] = ['alerts', 'balances'];

@WebSocketGateway({ cors: { origin: true, credentials: true } })
@UseGuards(WsAuthGuard)
export class StreamGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
  private readonly logger = new Logger(StreamGateway.name);
  private readonly subs: Array<{ unsubscribe: () => void }> = [];

  @WebSocketServer()
  server!: Server;

  constructor(private readonly appService: AppService) {}

  afterInit() {
    for (const channel of CHANNELS) {
      const sub = this.appService.attachAuthToPublisher((ctx, payload) => {
        const authLabel = String((ctx as any).role ?? 'anonymous');
        this.appService.publish(channel, { payload, _auth: { role: authLabel } });
      });
      this.subs.push(sub as any);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleConnection(client: any) {
    // Auth is enforced by WsAuthGuard before this hook runs.
    const authCtx = client.authContext as AuthContext | undefined;
    if (!authCtx) {
      this.logger.warn(`Client ${client.id} connected without auth`);
      return;
    }
    this.logger.debug(`Client ${client.id} connected as ${authCtx.userId}`);

    // Attach auth context to the client for downstream use.
    client.authContext = authCtx;
  }

  @SubscribeMessage('subscribe')
  subscribe(@ConnectedSocket() client: any, @MessageBody() channel: StreamChannel) {
    if (!CHANNELS.includes(channel)) {
      return { ok: false, error: 'unknown channel' };
    }
    void client.join(channel);
    return { ok: true, channel };
  }

  @SubscribeMessage('unsubscribe')
  unsubscribe(@ConnectedSocket() client: any, @MessageBody() channel: StreamChannel) {
    if (CHANNELS.includes(channel)) {
      void client.leave(channel);
    }
    return { ok: true };
  }

  onModuleDestroy() {
    this.subs.forEach((s) => s.unsubscribe());
  }
}
