import { Test, TestingModule } from '@nestjs/testing';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';
import { vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AlertCaseService AppController', () => {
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

  it('creates an alert case from high-risk anomalies and emits ALERT_CASES_CREATED', async () => {
    const res = await appController.handleAnomaly({
      entityId: 'ent-1',
      transactionId: 'tx-alert-1',
      isAnomaly: true,
      normalizedRisk: 0.95,
      reasonCodes: ['HIGH_AMOUNT_MAGNITUDE'],
    });

    expect(res.created).toBe(true);
    expect(res.caseRecord?.severity).toBe('CRITICAL');
    expect(emitMock).toHaveBeenCalledWith(
      KAFKA_TOPICS.ALERT_CASES_CREATED,
      expect.objectContaining({
        caseId: 'case-anom-tx-alert-1',
        severity: 'CRITICAL',
      }),
    );
  });
});
