import { Injectable, type MessageEvent } from '@nestjs/common';
import { Subject, type Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';

export interface StreamEvent {
  channel: 'alerts' | 'balances';
  payload: unknown;
  emittedAt: string;
}

@Injectable()
export class AppService {
  private readonly stream$ = new Subject<StreamEvent>();

  getHealth() {
    return { status: 'ok', service: 'realtime-streaming-service' };
  }

  publish(channel: 'alerts' | 'balances', payload: unknown): StreamEvent {
    const event: StreamEvent = {
      channel,
      payload,
      emittedAt: new Date().toISOString(),
    };
    this.stream$.next(event);
    return event;
  }

  subscribe(channel: 'alerts' | 'balances'): Observable<MessageEvent> {
    return this.stream$.pipe(
      filter((event) => event.channel === channel),
      map((event) => ({ data: event }) satisfies MessageEvent),
    );
  }
}
