import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AuditComplianceService AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('chains consecutive audit events using SHA-256 hashes', async () => {
    const first = await appController.handleAuditEvent({
      actorId: 'ingestion-service',
      action: 'TRANSACTION_INGESTED',
      resourceType: 'cash_transaction',
      resourceId: 'tx-1',
      payloadHash: 'hash-1',
    });
    const second = await appController.handleAuditEvent({
      actorId: 'alert-case-service',
      action: 'CASE_CREATED',
      resourceType: 'alert_case',
      resourceId: 'case-1',
      payloadHash: 'hash-2',
    });

    expect(first.previousHash).toBe('GENESIS');
    expect(second.previousHash).toBe(first.chainHash);
    expect(second.chainHash).toHaveLength(64);
  });
});
