import { Test, TestingModule } from '@nestjs/testing';
import { KAFKA_TOPICS } from '@Cash-Liquidity/kafka-contracts';
import { vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('IngestionService AppController', () => {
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

  it('parses camt.053 XML and emits normalized and audit Kafka events', () => {
    const xml = `
      <Document>
        <BkToCstmrStmt>
          <Stmt>
            <Acct><Id><IBAN>DE89370400440532013000</IBAN></Id></Acct>
            <Ntry>
              <NtryRef>REF-INGEST-1</NtryRef>
              <Amt Ccy="USD">25000</Amt>
              <CdtDbtInd>CRDT</CdtDbtInd>
              <ValDt><Dt>2026-12-04</Dt></ValDt>
            </Ntry>
          </Stmt>
        </BkToCstmrStmt>
      </Document>
    `;

    const result = appController.handleRawTransaction({
      correlationId: 'corr-ingest-1',
      payload: {
        entityId: 'ent-1',
        format: 'ISO20022_CAMT053',
        rawContent: xml,
      },
    });

    expect(result.normalizedCount).toBe(1);
    expect(emitMock).toHaveBeenCalledWith(
      KAFKA_TOPICS.TRANSACTIONS_NORMALIZED,
      expect.objectContaining({
        correlationId: 'corr-ingest-1',
        producerService: 'ingestion',
      }),
    );
    expect(emitMock).toHaveBeenCalledWith(
      KAFKA_TOPICS.AUDIT_EVENTS,
      expect.objectContaining({
        action: 'TRANSACTION_INGESTED',
        resourceId: 'REF-INGEST-1',
      }),
    );
  });
});
