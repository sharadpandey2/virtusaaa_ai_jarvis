import { Pool } from "pg";

export interface LiveTransactionRow {
  transaction_id: string;
  entity_id: string;
  account_id: string;
  amount: number;
  currency: string;
  direction: string;
  value_date: string;
  counterparty: string | null;
  source_format: string;
  created_at: string | Date;
  match_status: string | null;
  match_confidence: number | null;
  is_anomaly: boolean | null;
  normalized_risk: number | null;
  alert_cases: number | string;
}

let pool: Pool | null = null;

function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  if (!pool) {
    pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
  }
  return pool;
}

/**
 * Recent Kafka-normalized transactions (written by worker-service) with match,
 * risk, and alert-case state.
 *
 * This module reads DATABASE_URL at call time and does not import the validated
 * server env module, so Next.js can load the API route during build without
 * server env values.
 */
export async function listLiveTransactions(limit = 15): Promise<LiveTransactionRow[]> {
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 50);
  const result = await getPool().query(
    `SELECT
      ct.transaction_id,
      ct.entity_id,
      ct.account_id,
      ct.amount,
      ct.currency,
      ct.direction,
      ct.value_date,
      ct.counterparty,
      ct.source_format,
      ct.created_at,
      (
        SELECT m.status FROM reconciliation_matches m
        WHERE m.transaction_id = ct.transaction_id
        ORDER BY m.id DESC LIMIT 1
      ) AS match_status,
      (
        SELECT m.confidence FROM reconciliation_matches m
        WHERE m.transaction_id = ct.transaction_id
        ORDER BY m.id DESC LIMIT 1
      ) AS match_confidence,
      (
        SELECT a.is_anomaly FROM anomaly_assessments a
        WHERE a.transaction_id = ct.transaction_id
        ORDER BY a.id DESC LIMIT 1
      ) AS is_anomaly,
      (
        SELECT a.normalized_risk FROM anomaly_assessments a
        WHERE a.transaction_id = ct.transaction_id
        ORDER BY a.id DESC LIMIT 1
      ) AS normalized_risk,
      (
        SELECT COUNT(*) FROM alert_cases ac
        WHERE ac.metadata->>'transactionId' = ct.transaction_id
      ) AS alert_cases
    FROM cash_transactions ct
    ORDER BY ct.id DESC
    LIMIT $1`,
    [safeLimit],
  );
  return result.rows as LiveTransactionRow[];
}
