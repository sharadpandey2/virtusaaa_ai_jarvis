import { Test, TestingModule } from '@nestjs/testing';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';
import { vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('GraphCorrelationService AppController', () => {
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

  it('escalates anomalous transactions to GRAPH_CORRELATION_ALERTS', () => {
    const res = appController.handleAnomaly({
      entityId: 'ent-1',
      transactionId: 'tx-graph-1',
      isAnomaly: true,
      normalizedRisk: 0.92,
      reasonCodes: ['OFF_HOURS_EXECUTION'],
    });

    expect(res.escalated).toBe(true);
    expect(emitMock).toHaveBeenCalledWith(
      KAFKA_TOPICS.GRAPH_CORRELATION_ALERTS,
      expect.objectContaining({
        transactionId: 'tx-graph-1',
        severity: 'CRITICAL',
      }),
    );
  });
});
