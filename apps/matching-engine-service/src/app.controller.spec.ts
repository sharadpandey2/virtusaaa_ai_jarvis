import { Test, TestingModule } from '@nestjs/testing';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';
import { vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('MatchingEngineService AppController', () => {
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

  it('flags high-value unmatched debits and emits MATCHING_RESULTS', () => {
    const res = appController.handleNormalizedTransaction({
      payload: {
        transactionId: 'tx-99',
        entityId: 'ent-1',
        accountId: 'acct-1',
        amount: 750000,
        currency: 'USD',
        direction: 'DEBIT',
        valueDate: '2026-12-04',
        sourceFormat: 'JSON',
      },
    });

    expect(res.status).toBe('UNMATCHED');
    expect(emitMock).toHaveBeenCalledWith(
      KAFKA_TOPICS.MATCHING_RESULTS,
      expect.objectContaining({
        transactionId: 'tx-99',
        status: 'UNMATCHED',
      }),
    );
  });
});
