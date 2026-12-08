import { Test, TestingModule } from '@nestjs/testing';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';
import { vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('GenaiCopilotService AppController', () => {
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

  it('calls ml-workers /copilot/briefing and emits an audit event', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        briefing: 'Verified metrics: current_balance=100000.',
        citations: [{ sop_id: 'SOP-LIQ-001' }],
        numeric_verification: { passed: true },
      }),
    } as Response);

    const res = (await appController.handleBriefingQuery({
      query: 'intraday liquidity status',
      context_metrics: { current_balance: 100000 },
    })) as { numeric_verification: { passed: boolean } };

    expect(res.numeric_verification.passed).toBe(true);
    expect(emitMock).toHaveBeenCalledWith(
      KAFKA_TOPICS.AUDIT_EVENTS,
      expect.objectContaining({
        action: 'COPILOT_BRIEFING_GENERATED',
      }),
    );

    fetchSpy.mockRestore();
  });
});
