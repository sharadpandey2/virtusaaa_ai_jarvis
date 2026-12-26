import { Pool, type PoolClient } from "pg";

export type OverviewCurrency = "USD" | "EUR" | "GBP" | "JPY";
export type OverviewAccountType = "Nostro" | "Vostro" | "Custodian";
export type OverviewSeverity = "critical" | "warning" | "healthy";

export interface OverviewPosition {
  id: string;
  currency: OverviewCurrency;
  bank: string;
  accountNumber: string;
  accountType: OverviewAccountType;
  expectedBalance: number;
  actualBalance: number;
  liquidityBuffer: number;
  availableLiquidity: number;
  usdEquivalent: number;
  lastUpdatedUtc: string;
}

export interface OverviewIntradayPoint {
  time: string;
  expected: number;
  actual: number | null;
  forecast: number | null;
  bandLow: number | null;
  bandHigh: number | null;
}

export interface OverviewFeed {
  id: string;
  source: string;
  standard: string;
  latencySeconds: number;
  slaTargetSeconds: number;
  autoMatchRate: number;
  status: OverviewSeverity;
  lastHeartbeatUtc: string;
}

export interface TreasuryOverviewSeedPosition {
  id: string;
  currency: string;
  bank: string;
  accountNumber: string;
  accountType: string;
  expectedBalance: number;
  actualBalance: number;
  liquidityBuffer: number;
}

export interface TreasuryOverviewSeed {
  positions: TreasuryOverviewSeedPosition[];
  intradaySeries: OverviewIntradayPoint[];
  feeds: OverviewFeed[];
}

export interface TreasuryOverviewData {
  positions: OverviewPosition[];
  intradaySeries: OverviewIntradayPoint[];
  feeds: OverviewFeed[];
}

interface OverviewGlobal {
  __cashLiquidityOverviewPool?: Pool;
  __cashLiquidityOverviewTables?: Promise<void>;
}

const overviewGlobal = globalThis as unknown as OverviewGlobal;

const DEMO_ORG_ID = "org-demo-treasury";
const DEMO_ENTITY_ID = "ent-demo-treasury";
const INTRADAY_ACCOUNT_ID = "overview-intraday";

const FX_TO_USD: Record<OverviewCurrency, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  JPY: 0.0067,
};

const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS organization (
    id text PRIMARY KEY,
    name text NOT NULL,
    slug text NOT NULL UNIQUE,
    logo text,
    metadata text,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS treasury_entities (
    id text PRIMARY KEY,
    organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
    name text NOT NULL,
    lei text,
    base_currency text NOT NULL,
    country text,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS treasury_accounts (
    id text PRIMARY KEY,
    entity_id text NOT NULL REFERENCES treasury_entities(id) ON DELETE CASCADE,
    account_number text NOT NULL,
    iban text,
    account_type text NOT NULL DEFAULT 'NOSTRO',
    bank_name text,
    currency text NOT NULL,
    country text,
    opening_balance double precision NOT NULL DEFAULT 0,
    minimum_buffer double precision NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS account_balance_snapshots (
    id serial PRIMARY KEY,
    account_id text NOT NULL REFERENCES treasury_accounts(id) ON DELETE CASCADE,
    currency text NOT NULL,
    balance double precision NOT NULL,
    available_balance double precision,
    snapshot_at timestamp NOT NULL DEFAULT now(),
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS liquidity_forecasts (
    id serial PRIMARY KEY,
    account_id text NOT NULL,
    currency text NOT NULL,
    horizon_hours integer NOT NULL,
    min_projected_balance double precision NOT NULL,
    breach_probability double precision NOT NULL,
    forecasts jsonb NOT NULL,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS treasury_data_feeds (
    id text PRIMARY KEY,
    sort_order integer NOT NULL DEFAULT 0,
    source text NOT NULL,
    standard text NOT NULL,
    latency_seconds double precision NOT NULL,
    sla_target_seconds double precision NOT NULL,
    auto_match_rate double precision NOT NULL,
    status text NOT NULL,
    last_heartbeat_utc text NOT NULL
  )`,
];

function getPool(): Pool {
  if (!overviewGlobal.__cashLiquidityOverviewPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set. Add it to the project .env.local file.");
    }
    overviewGlobal.__cashLiquidityOverviewPool = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10_000,
    });
  }
  return overviewGlobal.__cashLiquidityOverviewPool;
}

async function ensureTables(): Promise<void> {
  if (!overviewGlobal.__cashLiquidityOverviewTables) {
    overviewGlobal.__cashLiquidityOverviewTables = (async () => {
      const pool = getPool();
      for (const statement of DDL) {
        await pool.query(statement);
      }
    })().catch((error: unknown) => {
      overviewGlobal.__cashLiquidityOverviewTables = undefined;
      throw error;
    });
  }
  await overviewGlobal.__cashLiquidityOverviewTables;
}

function toCurrency(value: string): OverviewCurrency {
  if (value === "USD" || value === "EUR" || value === "GBP" || value === "JPY") {
    return value;
  }
  return "USD";
}

function toAccountType(value: string): OverviewAccountType {
  const upper = value.toUpperCase();
  if (upper === "NOSTRO") return "Nostro";
  if (upper === "VOSTRO") return "Vostro";
  return "Custodian";
}

function toDbAccountType(value: string): string {
  const upper = value.toUpperCase();
  if (upper === "NOSTRO") return "NOSTRO";
  if (upper === "VOSTRO") return "VOSTRO";
  return "OPERATIONAL";
}

function toSeverity(value: string): OverviewSeverity {
  if (value === "critical" || value === "warning") return value;
  return "healthy";
}

function formatUtc(value: Date | string | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toISOString().slice(11, 19)} UTC`;
}

function parseIntraday(value: unknown): OverviewIntradayPoint[] {
  if (!Array.isArray(value)) return [];
  const points: OverviewIntradayPoint[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const point = raw as Record<string, unknown>;
    if (typeof point.time !== "string" || typeof point.expected !== "number") continue;
    points.push({
      time: point.time,
      expected: point.expected,
      actual: typeof point.actual === "number" ? point.actual : null,
      forecast: typeof point.forecast === "number" ? point.forecast : null,
      bandLow: typeof point.bandLow === "number" ? point.bandLow : null,
      bandHigh: typeof point.bandHigh === "number" ? point.bandHigh : null,
    });
  }
  return points;
}

async function seedOverview(
  client: PoolClient,
  seed: TreasuryOverviewSeed,
): Promise<void> {
  const orgResult = await client.query(
    "SELECT id FROM organization ORDER BY created_at, id LIMIT 1",
  );
  let organizationId = orgResult.rows[0]?.id as string | undefined;
  if (!organizationId) {
    organizationId = DEMO_ORG_ID;
    await client.query(
      `INSERT INTO organization (id, name, slug)
       VALUES ($1, $2, $3)
       ON CONFLICT (id) DO NOTHING`,
      [DEMO_ORG_ID, "Demo Treasury", "demo-treasury"],
    );
  }

  const entityResult = await client.query(
    "SELECT id FROM treasury_entities WHERE id=$1",
    [DEMO_ENTITY_ID],
  );
  if (entityResult.rows.length === 0) {
    await client.query(
      `INSERT INTO treasury_entities (id, organization_id, name, base_currency)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [DEMO_ENTITY_ID, organizationId, "Demo Treasury Entity", "USD"],
    );
  }

  for (const position of seed.positions) {
    await client.query(
      `INSERT INTO treasury_accounts
        (id, entity_id, account_number, account_type, bank_name, currency,
         opening_balance, minimum_buffer)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (id) DO NOTHING`,
      [
        position.id,
        DEMO_ENTITY_ID,
        position.accountNumber,
        toDbAccountType(position.accountType),
        position.bank,
        position.currency,
        position.expectedBalance,
        position.liquidityBuffer,
      ],
    );

    await client.query(
      `INSERT INTO account_balance_snapshots
        (account_id, currency, balance, available_balance)
       SELECT $1, $2, $3, $4
       WHERE NOT EXISTS (
         SELECT 1 FROM account_balance_snapshots WHERE account_id = $1
       )`,
      [
        position.id,
        position.currency,
        position.actualBalance,
        position.actualBalance - position.liquidityBuffer,
      ],
    );
  }

  const intradayResult = await client.query(
    "SELECT id FROM liquidity_forecasts WHERE account_id=$1 LIMIT 1",
    [INTRADAY_ACCOUNT_ID],
  );
  if (intradayResult.rows.length === 0 && seed.intradaySeries.length > 0) {
    const values = seed.intradaySeries.map((point) => point.expected);
    await client.query(
      `INSERT INTO liquidity_forecasts
        (account_id, currency, horizon_hours, min_projected_balance,
         breach_probability, forecasts)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
      [
        INTRADAY_ACCOUNT_ID,
        "USD",
        seed.intradaySeries.length,
        Math.min(...values),
        0,
        JSON.stringify(seed.intradaySeries),
      ],
    );
  }

  const feedCount = await client.query(
    "SELECT count(*)::int AS count FROM treasury_data_feeds",
  );
  if (Number(feedCount.rows[0]?.count ?? 0) === 0) {
    for (const [index, feed] of seed.feeds.entries()) {
      await client.query(
        `INSERT INTO treasury_data_feeds
          (id, sort_order, source, standard, latency_seconds, sla_target_seconds,
           auto_match_rate, status, last_heartbeat_utc)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (id) DO NOTHING`,
        [
          feed.id,
          index,
          feed.source,
          feed.standard,
          feed.latencySeconds,
          feed.slaTargetSeconds,
          feed.autoMatchRate,
          feed.status,
          feed.lastHeartbeatUtc,
        ],
      );
    }
  }
}

async function readPositions(client: PoolClient): Promise<OverviewPosition[]> {
  const result = await client.query(
    `SELECT a.id, a.currency, a.bank_name, a.account_number, a.account_type,
            a.opening_balance, a.minimum_buffer,
            s.balance, s.snapshot_at
     FROM treasury_accounts a
     LEFT JOIN LATERAL (
       SELECT balance, snapshot_at
       FROM account_balance_snapshots
       WHERE account_id = a.id
       ORDER BY snapshot_at DESC, id DESC
       LIMIT 1
     ) s ON true
     WHERE a.is_active = true
     ORDER BY a.created_at, a.id`,
  );

  return result.rows.map((row) => {
    const currency = toCurrency(String(row.currency));
    const expectedBalance = Number(row.opening_balance ?? 0);
    const actualBalance = row.balance == null ? 0 : Number(row.balance);
    const liquidityBuffer = Number(row.minimum_buffer ?? 0);
    return {
      id: String(row.id),
      currency,
      bank: String(row.bank_name ?? ""),
      accountNumber: String(row.account_number ?? ""),
      accountType: toAccountType(String(row.account_type ?? "NOSTRO")),
      expectedBalance,
      actualBalance,
      liquidityBuffer,
      availableLiquidity: actualBalance - liquidityBuffer,
      usdEquivalent: actualBalance * FX_TO_USD[currency],
      lastUpdatedUtc: formatUtc(row.snapshot_at ?? null),
    };
  });
}

async function readIntraday(client: PoolClient): Promise<OverviewIntradayPoint[]> {
  const result = await client.query(
    `SELECT forecasts FROM liquidity_forecasts
     WHERE account_id = $1
     ORDER BY id DESC
     LIMIT 1`,
    [INTRADAY_ACCOUNT_ID],
  );
  return parseIntraday(result.rows[0]?.forecasts);
}

async function readFeeds(client: PoolClient): Promise<OverviewFeed[]> {
  const result = await client.query(
    "SELECT * FROM treasury_data_feeds ORDER BY sort_order, id",
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    source: String(row.source),
    standard: String(row.standard),
    latencySeconds: Number(row.latency_seconds),
    slaTargetSeconds: Number(row.sla_target_seconds),
    autoMatchRate: Number(row.auto_match_rate),
    status: toSeverity(String(row.status)),
    lastHeartbeatUtc: String(row.last_heartbeat_utc),
  }));
}

/**
 * Seed the treasury tables once from the supplied baseline, then read the
 * persisted positions, intraday series and feed health from Postgres.
 */
export async function readTreasuryOverview(
  seed: TreasuryOverviewSeed,
): Promise<TreasuryOverviewData> {
  await ensureTables();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
      "treasury-overview-seed",
    ]);
    await seedOverview(client, seed);
    const positions = await readPositions(client);
    const intradaySeries = await readIntraday(client);
    const feeds = await readFeeds(client);
    await client.query("COMMIT");
    return { positions, intradaySeries, feeds };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
