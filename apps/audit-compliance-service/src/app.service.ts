import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import type { AuditLogEvent } from '@Cash-Liquidity/kafka-contracts';
import { computeAuditChainHash } from '@Cash-Liquidity/security-vault';
import { Pool } from 'pg';

export interface ChainedAuditRecord extends AuditLogEvent {
  eventId: string;
  chainHash: string;
  previousHash: string;
}

@Injectable()
export class AppService implements OnModuleDestroy {
  private lastHash = 'GENESIS';
  private pool: Pool | null = null;

  private getPool(): Pool | null {
    if (!process.env.DATABASE_URL) return null;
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

  getHello(): string {
    return 'audit-compliance-service ready';
  }

  async recordAuditEvent(event: AuditLogEvent): Promise<ChainedAuditRecord> {
    const previousHash = event.previousHash ?? this.lastHash;
    const chainHash = computeAuditChainHash(event, previousHash);
    this.lastHash = chainHash;

    const record: ChainedAuditRecord = {
      ...event,
      eventId: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      previousHash,
      chainHash,
    };

    const pool = this.getPool();
    if (pool) {
      try {
        await pool.query(
          `INSERT INTO audit_events (event_id, actor_id, action, resource_type, resource_id, payload_hash, previous_hash)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (event_id) DO NOTHING`,
          [
            record.eventId,
            record.actorId,
            record.action,
            record.resourceType,
            record.resourceId,
            record.chainHash,
            record.previousHash,
          ],
        );
      } catch {
        // Ignore transient DB errors while keeping in-memory hash chain intact.
      }
    }

    return record;
  }
}
