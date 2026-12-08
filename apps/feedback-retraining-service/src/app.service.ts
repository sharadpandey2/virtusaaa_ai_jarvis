import { Injectable } from '@nestjs/common';
import {
  OperatorFeedbackEventSchema,
  type OperatorFeedbackEvent,
} from '@Cash-Liquidity/kafka-contracts';

export interface RetrainingSignal {
  feedbackId: string;
  caseId: string;
  decision: OperatorFeedbackEvent['decision'];
  recommendedAnomalyThreshold: number;
  recordedAt: string;
}

@Injectable()
export class AppService {
  private anomalyThreshold = 0.7;
  private readonly history: RetrainingSignal[] = [];

  getHealth() {
    return {
      status: 'ok',
      service: 'feedback-retraining-service',
      currentAnomalyThreshold: this.anomalyThreshold,
      feedbackCount: this.history.length,
    };
  }

  recordFeedback(raw: unknown): RetrainingSignal {
    const event = OperatorFeedbackEventSchema.parse(raw);

    if (typeof event.adjustedThreshold === 'number') {
      this.anomalyThreshold = event.adjustedThreshold;
    } else if (event.decision === 'FALSE_POSITIVE') {
      this.anomalyThreshold = Math.min(0.95, +(this.anomalyThreshold + 0.02).toFixed(4));
    } else if (event.decision === 'CONFIRMED_ANOMALY') {
      this.anomalyThreshold = Math.max(0.4, +(this.anomalyThreshold - 0.02).toFixed(4));
    }

    const signal: RetrainingSignal = {
      feedbackId: event.feedbackId,
      caseId: event.caseId,
      decision: event.decision,
      recommendedAnomalyThreshold: this.anomalyThreshold,
      recordedAt: new Date().toISOString(),
    };

    this.history.push(signal);
    return signal;
  }

  listFeedback(limit = 50): RetrainingSignal[] {
    return this.history.slice(-limit);
  }
}
