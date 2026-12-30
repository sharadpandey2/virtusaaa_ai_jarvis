import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { AppService } from './app.service.js';

const queryMock = vi.fn();
const releaseMock = vi.fn();
const endMock = vi.fn();

vi.mock('pg', () => ({
  Pool: class {
    connect = vi.fn(async () => ({ query: queryMock, release: releaseMock }));
    end = endMock;
  },
}));

describe('feedback-retraining AppService', () => {
  const originalDbUrl = process.env.DATABASE_URL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
  });

  afterEach(() => {
    process.env.DATABASE_URL = originalDbUrl;
  });

  it('refuses to insert a stub row when operator_feedback is missing', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    queryMock.mockImplementation(async (sql: string) => {
      if (sql.includes('SELECT value FROM model_thresholds')) {
        return { rows: [{ value: 0.7 }] };
      }
      if (sql.includes('SELECT 1 FROM operator_feedback')) {
        return { rowCount: 0, rows: [] };
      }
      return { rows: [] };
    });

    const service = new AppService();
    await expect(
      service.recordFeedback({
        feedbackId: 'fb-missing',
        caseId: 'case-1',
        actorId: 'actor-1',
        decision: 'FALSE_POSITIVE',
      }),
    ).rejects.toThrow('operator_feedback row missing for feedbackId=fb-missing');

    expect(queryMock).toHaveBeenCalledWith('ROLLBACK');
    expect(releaseMock).toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it('records retraining signal and updates threshold when operator_feedback exists', async () => {
    queryMock.mockImplementation(async (sql: string) => {
      if (sql.includes('SELECT value FROM model_thresholds')) {
        return { rows: [{ value: 0.7 }] };
      }
      if (sql.includes('SELECT 1 FROM operator_feedback')) {
        return { rowCount: 1, rows: [{ '?column?': 1 }] };
      }
      return { rows: [] };
    });

    const service = new AppService();
    const signal = await service.recordFeedback({
      feedbackId: 'fb-1',
      caseId: 'case-1',
      actorId: 'actor-1',
      decision: 'FALSE_POSITIVE',
    });

    expect(signal.recommendedAnomalyThreshold).toBe(0.72);
    expect(queryMock).toHaveBeenCalledWith('COMMIT');
    expect(releaseMock).toHaveBeenCalled();
  });
});
