import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import type { AuditLogEvent } from '@Cash-Liquidity/contracts';
import { computeAuditChainHash } from '@Cash-Liquidity/security-vault';
import { randomBytes } from 'node:crypto';
import { Pool } from 'pg';

export interface ChainedAuditRecord extends AuditLogEvent {
  eventId: string;
  chainHash: string;
  previousHash: string;
}

@Injectable()
export class AppService implements OnModuleDestroy {
  private pool: Pool | null = null;

  private getPool(): Pool {
    if (!process.env.DATABASE_URL) {
      throw new Error('[audit-compliance] DATABASE_URL is not set; cannot persist audit events.');
    }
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

  /**
   * Append one audit event to the hash chain. A transaction-scoped advisory
   * lock plus a fresh read of the latest hash keeps the chain linear when
   * several worker instances write at the same time.
   */
  async recordAuditEvent(event: AuditLogEvent): Promise<ChainedAuditRecord> {
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT pg_advisory_xact_lock(hashtext('audit-events-chain'))");
      const latest = await client.query(
        'SELECT payload_hash FROM audit_events ORDER BY id DESC LIMIT 1',
      );
      const latestHash = latest.rows[0]?.payload_hash;
      const previousHash =
        event.previousHash ??
        (typeof latestHash === 'string' && latestHash.length > 0 ? latestHash : 'GENESIS');
      const chainHash = computeAuditChainHash(event, previousHash);

      const record: ChainedAuditRecord = {
        ...event,
        eventId: `audit-${Date.now()}-${randomBytes(3).toString('hex')}`,
        previousHash,
        chainHash,
      };

      await client.query(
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
      await client.query('COMMIT');
      return record;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      console.error(
        `[audit-compliance] could not save audit event ${event.action}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    } finally {
      client.release();
    }
  }
}
