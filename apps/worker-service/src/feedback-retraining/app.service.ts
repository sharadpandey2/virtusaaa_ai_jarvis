import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import {
  OperatorFeedbackEventSchema,
  type OperatorFeedbackEvent,
} from '@Cash-Liquidity/contracts';

export const ANOMALY_THRESHOLD_KEY = 'anomaly_threshold';
const DEFAULT_ANOMALY_THRESHOLD = 0.7;

export interface RetrainingSignal {
  feedbackId: string;
  caseId: string;
  decision: OperatorFeedbackEvent['decision'];
  recommendedAnomalyThreshold: number;
  recordedAt: string;
}

@Injectable()
export class AppService implements OnModuleDestroy {
  private pool: Pool | null = null;

  private getPool(): Pool {
    if (!process.env.DATABASE_URL) {
      throw new Error(
        '[feedback-retraining] DATABASE_URL is not set; cannot save feedback.',
      );
    }
    if (!this.pool) {
      this.pool = new Pool({ connectionString: process.env.DATABASE_URL });
    }
    return this.pool;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }

  private nextThreshold(
    current: number,
    event: OperatorFeedbackEvent,
  ): number {
    if (typeof event.adjustedThreshold === 'number') {
      return event.adjustedThreshold;
    }
    if (event.decision === 'FALSE_POSITIVE') {
      return Math.min(0.95, +(current + 0.02).toFixed(4));
    }
    if (event.decision === 'CONFIRMED_ANOMALY') {
      return Math.max(0.4, +(current - 0.02).toFixed(4));
    }
    return current;
  }

  async recordFeedback(raw: unknown): Promise<RetrainingSignal> {
    const event = OperatorFeedbackEventSchema.parse(raw);
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const thresholdRow = await client.query(
        'SELECT value FROM model_thresholds WHERE key = $1 FOR UPDATE',
        [ANOMALY_THRESHOLD_KEY],
      );
      const stored = Number(thresholdRow.rows[0]?.value);
      const current = Number.isFinite(stored) ? stored : DEFAULT_ANOMALY_THRESHOLD;
      const threshold = this.nextThreshold(current, event);

      const signal: RetrainingSignal = {
        feedbackId: event.feedbackId,
        caseId: event.caseId,
        decision: event.decision,
        recommendedAnomalyThreshold: threshold,
        recordedAt: new Date().toISOString(),
      };

      // The feedback row normally comes from the web workspace store. Insert a
      // stub when it is missing so the retraining signal foreign key holds.
      await client.query(
        `INSERT INTO operator_feedback (feedback_id, case_id, actor_id, decision, notes, adjusted_threshold)
         VALUES ($1, $2, NULL, $3, $4, $5)
         ON CONFLICT (feedback_id) DO NOTHING`,
        [
          event.feedbackId,
          event.caseId,
          event.decision,
          event.notes ?? null,
          event.adjustedThreshold ?? null,
        ],
      );
      await client.query(
        `INSERT INTO retraining_signals
           (feedback_id, case_id, decision, recommended_anomaly_threshold, applied)
         SELECT $1, $2, $3, $4, true
         WHERE NOT EXISTS (
           SELECT 1 FROM retraining_signals WHERE feedback_id = $1
         )`,
        [event.feedbackId, event.caseId, event.decision, threshold],
      );
      await client.query(
        `INSERT INTO model_thresholds (key, value, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (key) DO UPDATE
           SET value = EXCLUDED.value,
               description = EXCLUDED.description,
               updated_at = now()`,
        [
          ANOMALY_THRESHOLD_KEY,
          threshold,
          'Anomaly risk threshold read by ml-orchestrator.',
        ],
      );
      await client.query('COMMIT');
      return signal;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      console.error(
        `[feedback-retraining] could not save feedback ${event.feedbackId} to Postgres: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    } finally {
      client.release();
    }
  }
}
