import { Test, TestingModule } from '@nestjs/testing';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';
import { vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('MlOrchestratorService AppController', () => {
  let appController: AppController;
  const emitMock = vi.fn();

  beforeEach(async () => {
    emitMock.mockClear();
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: 'KAFKA_PRODUCER',
          useValue: { emit: emitMock },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('scores normalized transactions via ml-workers and emits ML_ANOMALY_SCORED', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        results: [
          {
            is_anomaly: true,
            normalized_risk: 0.91,
            reason_codes: ['HIGH_AMOUNT_MAGNITUDE'],
          },
        ],
      }),
    } as Response);

    const result = await appController.handleNormalizedTransaction({
      payload: {
        transactionId: 'tx-ml-1',
        entityId: 'ent-1',
        accountId: 'acct-1',
        amount: 900000,
        currency: 'USD',
        direction: 'DEBIT',
        valueDate: '2026-12-04',
        sourceFormat: 'JSON',
      },
    });

    expect(result.isAnomaly).toBe(true);
    expect(result.normalizedRisk).toBe(0.91);
    expect(emitMock).toHaveBeenCalledWith(
      KAFKA_TOPICS.ML_ANOMALY_SCORED,
      expect.objectContaining({
        transactionId: 'tx-ml-1',
        isAnomaly: true,
      }),
    );

    fetchSpy.mockRestore();
  });
});
