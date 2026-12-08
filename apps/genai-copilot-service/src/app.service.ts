import { Inject, Injectable, Optional } from '@nestjs/common';
import type { ClientKafka } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';

export interface CopilotQueryPayload {
  query: string;
  context_metrics?: Record<string, unknown>;
  top_k?: number;
}

@Injectable()
export class AppService {
  constructor(
    @Optional()
    @Inject('KAFKA_PRODUCER')
    private readonly kafkaClient?: ClientKafka,
  ) {}

  getHello(): string {
    return 'genai-copilot-service ready';
  }

  async generateBriefing(payload: CopilotQueryPayload) {
    const mlBaseUrl = process.env.ML_WORKERS_URL ?? 'http://localhost:8081';
    const response = await fetch(`${mlBaseUrl}/copilot/briefing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(`ml-workers copilot briefing failed: ${response.status}`);
    }
    const result = await response.json();

    this.kafkaClient?.emit(KAFKA_TOPICS.AUDIT_EVENTS, {
      actorId: 'genai-copilot-service',
      action: 'COPILOT_BRIEFING_GENERATED',
      resourceType: 'copilot_briefing',
      resourceId: `briefing-${Date.now()}`,
      payloadHash: 'verified-rag',
    });

    return result;
  }
}
