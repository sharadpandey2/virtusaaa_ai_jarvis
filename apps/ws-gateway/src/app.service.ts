import { Injectable, type MessageEvent } from '@nestjs/common';
import { Subject, type Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';

export type StreamChannel = 'alerts' | 'balances' | 'transactions';

export interface StreamEvent {
  channel: StreamChannel;
  payload: unknown;
  emittedAt: string;
}

@Injectable()
export class AppService {
  private readonly stream$ = new Subject<StreamEvent>();

  getHealth() {
    return { status: 'ok', service: 'ws-gateway' };
  }

  publish(channel: StreamChannel, payload: unknown): StreamEvent {
    const event: StreamEvent = {
      channel,
      payload,
      emittedAt: new Date().toISOString(),
    };
    this.stream$.next(event);
    return event;
  }

  events(channel: StreamChannel): Observable<StreamEvent> {
    return this.stream$.pipe(filter((event) => event.channel === channel));
  }

  subscribe(channel: StreamChannel): Observable<MessageEvent> {
    return this.events(channel).pipe(map((event) => ({ data: event }) satisfies MessageEvent));
  }
}
