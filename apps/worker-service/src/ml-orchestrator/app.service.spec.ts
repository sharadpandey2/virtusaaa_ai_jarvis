import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { AppService } from './app.service.js';

const queryMock = vi.fn();
const endMock = vi.fn();

vi.mock('pg', () => ({
  Pool: class {
    query = queryMock;
    end = endMock;
  },
}));

describe('ml-orchestrator AppService', () => {
  const originalDbUrl = process.env.DATABASE_URL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
  });

  afterEach(() => {
    process.env.DATABASE_URL = originalDbUrl;
    vi.unstubAllGlobals();
  });

  it('rethrows persistence errors so upstream retries instead of dropping events', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          model: 'isolation_forest',
          results: [{ is_anomaly: true, normalized_risk: 0.9, reason_codes: ['SPIKE'] }],
        }),
      }),
    );

    queryMock.mockImplementation(async (sql: string) => {
      if (sql.includes('INSERT INTO anomaly_assessments')) {
        throw new Error('db write failed');
      }
      if (sql.includes('model_thresholds')) {
        return { rows: [{ value: 0.7 }] };
      }
      return { rows: [{ count: 1 }] };
    });

    const service = new AppService();
    await expect(
      service.scoreTransactionAnomaly({
        transactionId: 'tx-1',
        entityId: 'ent-1',
        accountId: 'ACC-USD-001',
        amount: 1000,
        currency: 'USD',
        counterparty: 'ACME',
      } as any),
    ).rejects.toThrow('db write failed');

    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });
});
