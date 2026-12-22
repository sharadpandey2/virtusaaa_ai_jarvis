import type { IntradayPoint } from "@/types/treasury";

/* ------------------------------------------------------------------ */
/* Funding & approval queue                                            */
/* ------------------------------------------------------------------ */

export type FundingKind = "transfer" | "credit-line-draw";

export type FundingStatus = "suggested" | "approved" | "rejected";

export interface FundingOption {
  id: string;
  facility: string;
  kind: FundingKind;
  sourceAccount: string;
  targetAccount: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  costBps: number;
  cutoffUtc: string;
  rationale: string;
  requestedBy: string;
  status: FundingStatus;
}

export const INITIAL_FUNDING: FundingOption[] = [
  {
    id: "FND-301",
    facility: "Intraday Repo Drawdown",
    kind: "credit-line-draw",
    sourceAccount: "CUST-USD-0411 (Citibank)",
    targetAccount: "NOSTRO-USD-0014 (JPMorgan NY)",
    amount: 5_000_000,
    currency: "USD",
    costBps: 12,
    cutoffUtc: "15:00 UTC",
    rationale:
      "Covers the USD 5.00M DvP shortfall on NOSTRO-USD-0014 before the Fedwire cut-off.",
    requestedBy: "Forecast Engine",
    status: "suggested",
  },
  {
    id: "FND-302",
    facility: "Inter-Account Nostro Sweep",
    kind: "transfer",
    sourceAccount: "NOSTRO-EUR-0089 (Deutsche Bank)",
    targetAccount: "TARGET2 Sweep Pool",
    amount: 1_200_000,
    currency: "EUR",
    costBps: 0,
    cutoffUtc: "16:00 UTC",
    rationale:
      "Rebalances surplus EUR liquidity to the TARGET2 sweep pool before the 16:00 UTC window.",
    requestedBy: "Liquidity Manager",
    status: "suggested",
  },
  {
    id: "FND-303",
    facility: "Committed Credit-Line Draw",
    kind: "credit-line-draw",
    sourceAccount: "JPM Intraday Facility (USD 25.00M line)",
    targetAccount: "NOSTRO-GBP-0032 (Barclays)",
    amount: 2_000_000,
    currency: "GBP",
    costBps: 18,
    cutoffUtc: "15:20 UTC",
    rationale:
      "Protects the GBP buffer after the GBP 350K unmatched CHAPS wire before CHAPS cut-off.",
    requestedBy: "Forecast Engine",
    status: "suggested",
  },
  {
    id: "FND-304",
    facility: "Custody Liquidity Transfer",
    kind: "transfer",
    sourceAccount: "CUST-USD-0411 (Citibank)",
    targetAccount: "NOSTRO-USD-0014 (JPMorgan NY)",
    amount: 2_500_000,
    currency: "USD",
    costBps: 4,
    cutoffUtc: "15:00 UTC",
    rationale:
      "Pre-funds the afternoon Fedwire run. Approved and dispatched to Settlements.",
    requestedBy: "Liquidity Manager",
    status: "approved",
  },
];

export interface FundingAuditEntry {
  id: string;
  timestampUtc: string;
  actor: string;
  action: string;
  fundingId: string;
  detail: string;
  hash: string;
}

export const INITIAL_FUNDING_AUDIT: FundingAuditEntry[] = [
  {
    id: "FA-1004",
    timestampUtc: "14:12 UTC",
    actor: "M. Iyer",
    action: "APPROVED",
    fundingId: "FND-304",
    detail:
      "Custody liquidity transfer USD 2.50M from CUST-USD-0411 to NOSTRO-USD-0014.",
    hash: "9c1e27b4f0aa...51d0",
  },
  {
    id: "FA-1003",
    timestampUtc: "14:10 UTC",
    actor: "Forecast Engine",
    action: "SUGGESTED",
    fundingId: "FND-301",
    detail:
      "Intraday repo drawdown USD 5.00M suggested to cover the 15:30 UTC shortfall.",
    hash: "4b7d10e9c3f2...8a61",
  },
  {
    id: "FA-1002",
    timestampUtc: "14:08 UTC",
    actor: "Liquidity Manager",
    action: "SUGGESTED",
    fundingId: "FND-302",
    detail: "Inter-account Nostro sweep EUR 1.20M queued for TARGET2 window.",
    hash: "1f03aa72d6b8...0c44",
  },
  {
    id: "FA-1001",
    timestampUtc: "13:58 UTC",
    actor: "Liquidity Manager",
    action: "SUGGESTED",
    fundingId: "FND-304",
    detail:
      "Custody liquidity transfer USD 2.50M requested for the afternoon Fedwire run.",
    hash: "7a52c93e01dd...f392",
  },
];

/* ------------------------------------------------------------------ */
/* Real-time cash & position ladder                                    */
/* ------------------------------------------------------------------ */

export type LadderRisk = "low" | "medium" | "high" | "critical";

export interface PositionLadderRow {
  id: string;
  currency: "USD" | "EUR" | "GBP" | "JPY";
  bank: string;
  accountNumber: string;
  accountType: "Nostro" | "Vostro" | "Custodian";
  openingBalance: number;
  expectedBalance: number;
  actualBalance: number;
  liquidityBuffer: number;
  usdEquivalent: number;
  overdraftLimit: number;
  cutoffRail: string;
  cutoffUtc: string;
  cutoffMinutesRemaining: number;
  lastUpdatedUtc: string;
}

export const POSITION_LADDER: PositionLadderRow[] = [
  {
    id: "pos-usd-jpm",
    currency: "USD",
    bank: "JPMorgan Chase NY",
    accountNumber: "NOSTRO-USD-0014",
    accountType: "Nostro",
    openingBalance: 48_200_000,
    expectedBalance: 42_500_000,
    actualBalance: 37_500_000,
    liquidityBuffer: 10_000_000,
    usdEquivalent: 37_500_000,
    overdraftLimit: 0,
    cutoffRail: "Fedwire Funds",
    cutoffUtc: "15:00 UTC",
    cutoffMinutesRemaining: 38,
    lastUpdatedUtc: "14:22:08 UTC",
  },
  {
    id: "pos-eur-db",
    currency: "EUR",
    bank: "Deutsche Bank Frankfurt",
    accountNumber: "NOSTRO-EUR-0089",
    accountType: "Nostro",
    openingBalance: 21_000_000,
    expectedBalance: 24_000_000,
    actualBalance: 24_000_000,
    liquidityBuffer: 5_000_000,
    usdEquivalent: 25_920_000,
    overdraftLimit: 5_000_000,
    cutoffRail: "TARGET2",
    cutoffUtc: "16:00 UTC",
    cutoffMinutesRemaining: 98,
    lastUpdatedUtc: "14:21:54 UTC",
  },
  {
    id: "pos-gbp-barc",
    currency: "GBP",
    bank: "Barclays London",
    accountNumber: "NOSTRO-GBP-0032",
    accountType: "Nostro",
    openingBalance: 15_600_000,
    expectedBalance: 14_200_000,
    actualBalance: 13_850_000,
    liquidityBuffer: 3_000_000,
    usdEquivalent: 17_589_500,
    overdraftLimit: 0,
    cutoffRail: "CHAPS UK",
    cutoffUtc: "15:30 UTC",
    cutoffMinutesRemaining: 68,
    lastUpdatedUtc: "14:21:40 UTC",
  },
  {
    id: "pos-usd-citi",
    currency: "USD",
    bank: "Citibank Custody",
    accountNumber: "CUST-USD-0411",
    accountType: "Custodian",
    openingBalance: 18_400_000,
    expectedBalance: 18_400_000,
    actualBalance: 18_400_000,
    liquidityBuffer: 4_000_000,
    usdEquivalent: 18_400_000,
    overdraftLimit: 0,
    cutoffRail: "Fedwire Funds",
    cutoffUtc: "15:00 UTC",
    cutoffMinutesRemaining: 38,
    lastUpdatedUtc: "14:22:01 UTC",
  },
  {
    id: "pos-jpy-mufg",
    currency: "JPY",
    bank: "MUFG Tokyo",
    accountNumber: "NOSTRO-JPY-0057",
    accountType: "Nostro",
    openingBalance: 2_100_000_000,
    expectedBalance: 2_450_000_000,
    actualBalance: 2_380_000_000,
    liquidityBuffer: 300_000_000,
    usdEquivalent: 15_760_000,
    overdraftLimit: 100_000_000,
    cutoffRail: "BOJ-NET",
    cutoffUtc: "17:00 UTC",
    cutoffMinutesRemaining: 158,
    lastUpdatedUtc: "14:20:33 UTC",
  },
];

export interface LadderMetrics {
  gap: number;
  available: number;
  availableUsd: number;
  bufferUtilizationPct: number;
  overdraftHeadroom: number;
  risk: LadderRisk;
}

export function getLadderMetrics(row: PositionLadderRow): LadderMetrics {
  const bufferUtilizationPct =
    row.actualBalance > 0 ? (row.liquidityBuffer / row.actualBalance) * 100 : 100;
  const gap = row.expectedBalance - row.actualBalance;
  const available = row.actualBalance - row.liquidityBuffer;
  const fxRate = row.actualBalance > 0 ? row.usdEquivalent / row.actualBalance : 1;
  const overdraftHeadroom = available + row.overdraftLimit;

  let risk: LadderRisk = "low";
  if (overdraftHeadroom < 0) risk = "critical";
  else if (gap > 0 || bufferUtilizationPct >= 85) risk = "high";
  else if (bufferUtilizationPct >= 70) risk = "medium";

  return {
    gap,
    available,
    availableUsd: available * fxRate,
    bufferUtilizationPct,
    overdraftHeadroom,
    risk,
  };
}

export const LADDER_RISK_LABEL: Record<LadderRisk, string> = {
  low: "No risk",
  medium: "Watch",
  high: "Shortfall risk",
  critical: "Overdraft risk",
};

export const LADDER_RISK_STYLE: Record<LadderRisk, string> = {
  low: "border-emerald-200 bg-emerald-50 text-emerald-700",
  medium: "border-amber-200 bg-amber-50 text-amber-800",
  high: "border-orange-200 bg-orange-50 text-orange-800",
  critical: "border-rose-200 bg-rose-50 text-rose-700",
};

/* ------------------------------------------------------------------ */
/* Intraday forecasting & stress testing                               */
/* ------------------------------------------------------------------ */

export const MIN_OPERATING_BALANCE_USD_M = 99.1;

export const FORECAST_SERIES: IntradayPoint[] = [
  { time: "08:00", expected: 94.0, actual: 94.0, forecast: null, bandLow: null, bandHigh: null },
  { time: "09:30", expected: 96.5, actual: 96.2, forecast: null, bandLow: null, bandHigh: null },
  { time: "11:00", expected: 98.2, actual: 97.9, forecast: null, bandLow: null, bandHigh: null },
  { time: "12:30", expected: 101.0, actual: 99.8, forecast: null, bandLow: null, bandHigh: null },
  { time: "14:00", expected: 99.1, actual: 99.41, forecast: 99.41, bandLow: 98.2, bandHigh: 100.6 },
  { time: "14:30", expected: 100.2, actual: null, forecast: 99.0, bandLow: 97.6, bandHigh: 100.4 },
  { time: "15:00", expected: 101.0, actual: null, forecast: 98.1, bandLow: 96.4, bandHigh: 99.8 },
  { time: "15:30", expected: 102.4, actual: null, forecast: 96.8, bandLow: 94.1, bandHigh: 99.5 },
  { time: "16:00", expected: 103.0, actual: null, forecast: 98.3, bandLow: 95.2, bandHigh: 101.4 },
  { time: "16:30", expected: 103.6, actual: null, forecast: 100.5, bandLow: 96.8, bandHigh: 104.2 },
  { time: "17:00", expected: 104.0, actual: null, forecast: 101.2, bandLow: 97.8, bandHigh: 104.6 },
];

export interface StressScenario {
  id: string;
  name: string;
  description: string;
  shockUsdM: number;
  shockFromTime: string;
}

export const STRESS_SCENARIOS: StressScenario[] = [
  {
    id: "base",
    name: "Base Forecast",
    description: "Expected flow pattern with p10–p90 prediction intervals.",
    shockUsdM: 0,
    shockFromTime: "14:00",
  },
  {
    id: "delayed-inflows",
    name: "Delayed Inflows",
    description:
      "A USD 5.0M DvP receipt arrives 90 minutes late, after the 15:00 UTC Fedwire window.",
    shockUsdM: 5,
    shockFromTime: "14:30",
  },
  {
    id: "settlement-spikes",
    name: "Settlement Spikes",
    description:
      "A USD 8.0M net outgoing settlement batch hits NOSTRO-USD-0014 at 15:00 UTC.",
    shockUsdM: 8,
    shockFromTime: "15:00",
  },
  {
    id: "funding-shortfall",
    name: "Funding Shortfall",
    description:
      "The USD 12.0M committed credit line is not renewed, so the gap is unfunded from 14:00 UTC.",
    shockUsdM: 12,
    shockFromTime: "14:00",
  },
];

export function buildStressSeries(
  base: IntradayPoint[],
  scenario: StressScenario,
): IntradayPoint[] {
  const idx = base.findIndex((p) => p.time >= scenario.shockFromTime);
  if (scenario.shockUsdM === 0 || idx === -1) return base;
  const round = (v: number) => Math.round(v * 100) / 100;
  return base.map((p, i) => {
    if (i < idx) return p;
    return {
      ...p,
      forecast: p.forecast === null ? null : round(p.forecast - scenario.shockUsdM),
      bandLow: p.bandLow === null ? null : round(p.bandLow - scenario.shockUsdM),
      bandHigh: p.bandHigh === null ? null : round(p.bandHigh - scenario.shockUsdM),
    };
  });
}

export interface StressSummary {
  minBalanceUsdM: number;
  shortfallUsdM: number;
  breachTime: string | null;
  status: "ok" | "breach" | "critical";
}

export function summarizeStress(series: IntradayPoint[]): StressSummary {
  let minBalance = Number.POSITIVE_INFINITY;
  let breachTime: string | null = null;
  for (const p of series) {
    if (p.bandLow === null || p.forecast === null) continue;
    if (p.bandLow < minBalance) minBalance = p.bandLow;
    if (breachTime === null && p.bandLow < MIN_OPERATING_BALANCE_USD_M) {
      breachTime = p.time;
    }
  }
  const shortfall = Math.max(
    0,
    Math.round((MIN_OPERATING_BALANCE_USD_M - minBalance) * 100) / 100,
  );
  const status: StressSummary["status"] =
    shortfall >= 8 ? "critical" : shortfall > 0 ? "breach" : "ok";
  return {
    minBalanceUsdM: Math.round(minBalance * 100) / 100,
    shortfallUsdM: shortfall,
    breachTime,
    status,
  };
}

/* ------------------------------------------------------------------ */
/* BCBS 248 monitoring & reporting                                     */
/* ------------------------------------------------------------------ */

export type BcbsStatus = "within_limit" | "near_limit" | "breach";

export interface BcbsMetric {
  id: string;
  metric: string;
  definition: string;
  value: string;
  limit: string;
  utilizationPct: number | null;
  status: BcbsStatus;
  updatedUtc: string;
}

export const BCBS248_METRICS: BcbsMetric[] = [
  {
    id: "M-01",
    metric: "Daily maximum intraday liquidity usage",
    definition: "Largest intraday net debit position across all accounts today.",
    value: "USD 37.50M",
    limit: "USD 40.00M",
    utilizationPct: 93.8,
    status: "near_limit",
    updatedUtc: "14:22 UTC",
  },
  {
    id: "M-02",
    metric: "Available intraday liquidity at start of day",
    definition: "Opening cash balances plus committed intraday credit lines at 08:00 UTC.",
    value: "USD 63.30M",
    limit: "No fixed limit",
    utilizationPct: null,
    status: "within_limit",
    updatedUtc: "08:00 UTC",
  },
  {
    id: "M-03",
    metric: "Intraday credit lines drawn",
    definition: "Total credit-line drawdowns used today against committed lines.",
    value: "USD 23.00M",
    limit: "USD 25.00M",
    utilizationPct: 92.0,
    status: "near_limit",
    updatedUtc: "14:20 UTC",
  },
  {
    id: "M-04",
    metric: "Time-specific obligations outstanding",
    definition: "Payments with a fixed market cut-off that are not yet settled.",
    value: "3 obligations",
    limit: "Max 5 obligations",
    utilizationPct: 60.0,
    status: "within_limit",
    updatedUtc: "14:21 UTC",
  },
  {
    id: "M-05",
    metric: "Total intraday payments settled",
    definition: "Gross value of payments settled through all rails today.",
    value: "USD 412.60M",
    limit: "No fixed limit",
    utilizationPct: null,
    status: "within_limit",
    updatedUtc: "14:22 UTC",
  },
  {
    id: "M-06",
    metric: "Credit line reporting completeness",
    definition: "Correspondent bank intraday credit line confirmations received.",
    value: "4 of 5 banks",
    limit: "5 of 5 banks",
    utilizationPct: 80.0,
    status: "breach",
    updatedUtc: "14:15 UTC",
  },
];

export type BcbsBreachStatus = "open" | "acknowledged" | "escalated";

export interface BcbsBreach {
  id: string;
  metric: string;
  limit: string;
  actual: string;
  breachTimeUtc: string;
  severity: "critical" | "high" | "medium";
  owner: string;
  status: BcbsBreachStatus;
  note: string;
}

export const BCBS248_BREACHES: BcbsBreach[] = [
  {
    id: "BR-248-01",
    metric: "Credit line reporting completeness",
    limit: "5 of 5 bank confirmations",
    actual: "4 of 5 bank confirmations",
    breachTimeUtc: "14:15 UTC",
    severity: "high",
    owner: "Risk Office",
    status: "open",
    note: "Confirmation from one correspondent bank is not received for today.",
  },
  {
    id: "BR-248-02",
    metric: "Time-specific obligation — Fedwire 15:00 UTC",
    limit: "0 unsettled obligations at cut-off",
    actual: "USD 5.00M unsettled",
    breachTimeUtc: "14:05 UTC",
    severity: "critical",
    owner: "Treasury Front Office",
    status: "open",
    note: "DvP delivery #CS-88412 failed. The payment may miss the Fedwire cut-off.",
  },
  {
    id: "BR-248-03",
    metric: "Intraday net debit limit — NOSTRO-GBP-0032",
    limit: "GBP 1.00M",
    actual: "GBP 1.40M",
    breachTimeUtc: "13:52 UTC",
    severity: "medium",
    owner: "Treasury Front Office",
    status: "acknowledged",
    note: "Unmatched CHAPS debit of GBP 350K pushed the account over its limit.",
  },
];

export type BcbsResubmissionStatus = "flagged" | "resubmitted" | "cleared";

export interface BcbsResubmission {
  id: string;
  paymentRef: string;
  account: string;
  amount: string;
  reason: string;
  flaggedAtUtc: string;
  resubmitByUtc: string;
  status: BcbsResubmissionStatus;
}

export const BCBS248_RESUBMISSIONS: BcbsResubmission[] = [
  {
    id: "RSB-01",
    paymentRef: "PMT-88412",
    account: "NOSTRO-USD-0014",
    amount: "USD 5.00M",
    reason: "DvP leg rejected by custodian. Payment must be resubmitted before the Fedwire cut-off.",
    flaggedAtUtc: "13:48 UTC",
    resubmitByUtc: "14:40 UTC",
    status: "flagged",
  },
  {
    id: "RSB-02",
    paymentRef: "PMT-77301",
    account: "NOSTRO-GBP-0032",
    amount: "GBP 350.0K",
    reason: "Beneficiary account is invalid in the CHAPS message. Correct and resubmit.",
    flaggedAtUtc: "14:02 UTC",
    resubmitByUtc: "15:10 UTC",
    status: "flagged",
  },
  {
    id: "RSB-03",
    paymentRef: "PMT-66120",
    account: "NOSTRO-EUR-0089",
    amount: "EUR 600.0K",
    reason: "TARGET2 message rejected. Resubmitted with the corrected BIC.",
    flaggedAtUtc: "12:20 UTC",
    resubmitByUtc: "13:55 UTC",
    status: "resubmitted",
  },
];

/* ------------------------------------------------------------------ */
/* Liquidity anomaly alerts                                            */
/* ------------------------------------------------------------------ */

export type AnomalyType =
  | "Unexpected Withdrawal"
  | "Funding Gap"
  | "Unusual Intraday Swing";

export type AnomalyStatus = "open" | "acknowledged" | "escalated";

export interface LiquidityAnomaly {
  id: string;
  type: AnomalyType;
  severity: "critical" | "high" | "medium";
  account: string;
  bank: string;
  currency: "USD" | "EUR" | "GBP";
  amount: number;
  detectedAtUtc: string;
  cutoffUtc: string;
  minutesToCutoff: number;
  observed: string;
  baseline: string;
  deviation: string;
  detail: string;
  recommendedAction: string;
  status: AnomalyStatus;
}

export const LIQUIDITY_ANOMALIES: LiquidityAnomaly[] = [
  {
    id: "ANM-501",
    type: "Funding Gap",
    severity: "critical",
    account: "NOSTRO-USD-0014",
    bank: "JPMorgan Chase NY",
    currency: "USD",
    amount: 5_000_000,
    detectedAtUtc: "13:47 UTC",
    cutoffUtc: "15:00 UTC",
    minutesToCutoff: 38,
    observed: "Actual USD 37.50M vs expected USD 42.50M",
    baseline: "Gap < USD 0.50M at this time of day",
    deviation: "10x baseline gap",
    detail:
      "The USD 5.00M DvP receipt #CS-88412 did not arrive before the Fedwire window. The account may breach its buffer before cut-off.",
    recommendedAction:
      "Approve the USD 5.00M intraday repo drawdown from CUST-USD-0411.",
    status: "open",
  },
  {
    id: "ANM-502",
    type: "Unexpected Withdrawal",
    severity: "high",
    account: "NOSTRO-GBP-0032",
    bank: "Barclays London",
    currency: "GBP",
    amount: 350_000,
    detectedAtUtc: "14:05 UTC",
    cutoffUtc: "15:30 UTC",
    minutesToCutoff: 68,
    observed: "GBP 350K CHAPS debit with no matching TMS payment order",
    baseline: "0 unmatched debits today",
    deviation: "3.4σ above baseline",
    detail:
      "ISO 20022 camt.054 shows a GBP 350K debit. No internal payment order exists in the TMS.",
    recommendedAction:
      "Re-trigger the SAP ERP payment batch sync and verify the beneficiary with Apex Clearing UK.",
    status: "open",
  },
  {
    id: "ANM-503",
    type: "Unusual Intraday Swing",
    severity: "high",
    account: "CUST-USD-0411",
    bank: "Citibank Custody",
    currency: "USD",
    amount: 6_200_000,
    detectedAtUtc: "13:40 UTC",
    cutoffUtc: "15:00 UTC",
    minutesToCutoff: 38,
    observed: "Balance moved +USD 6.20M (+14.8%) in 35 minutes",
    baseline: "35-minute swing < USD 1.50M (p99)",
    deviation: "4.1σ above baseline",
    detail:
      "A large custody inflow arrived outside the expected settlement calendar. Confirm the source before using the funds for funding.",
    recommendedAction:
      "Confirm the inflow source with Citibank Custody operations before 14:45 UTC.",
    status: "open",
  },
  {
    id: "ANM-504",
    type: "Unexpected Withdrawal",
    severity: "high",
    account: "NOSTRO-EUR-0089",
    bank: "Deutsche Bank Frankfurt",
    currency: "EUR",
    amount: 900_000,
    detectedAtUtc: "13:58 UTC",
    cutoffUtc: "16:00 UTC",
    minutesToCutoff: 98,
    observed: "EUR 900K outgoing payment outside the approved batch",
    baseline: "Batch releases only at 11:00 and 15:00 UTC",
    deviation: "2.9σ above baseline",
    detail:
      "The debit is not in the approved treasury payment batch. It may be an operational error.",
    recommendedAction:
      "Contact the EUR payments team and hold the EUR 1.20M TARGET2 sweep until confirmed.",
    status: "acknowledged",
  },
  {
    id: "ANM-505",
    type: "Unusual Intraday Swing",
    severity: "medium",
    account: "NOSTRO-EUR-0089",
    bank: "Deutsche Bank Frankfurt",
    currency: "EUR",
    amount: 1_800_000,
    detectedAtUtc: "14:12 UTC",
    cutoffUtc: "16:00 UTC",
    minutesToCutoff: 98,
    observed: "Balance moved +EUR 1.80M (+8.1%) in 20 minutes",
    baseline: "20-minute swing < EUR 0.90M (p99)",
    deviation: "2.6σ above baseline",
    detail:
      "A EUR inflow arrived earlier than forecast. Review the forecast update before the TARGET2 cut-off.",
    recommendedAction:
      "Refresh the EUR forecast and re-check the TARGET2 sweep size.",
    status: "open",
  },
];

export const TREASURY_COPILOT_BRIEF = {
  title: "Liquidity Desk Briefing",
  summary:
    "USD 5.00M projected shortfall at 15:30 UTC on NOSTRO-USD-0014. An intraday repo drawdown from Citibank Custody covers the gap before the Fedwire cut-off.",
  actions: [
    "Confirm USD 5.00M intraday repo drawdown before 15:00 UTC.",
    "Watch the 15:30 UTC p10 forecast dip to USD 94.10M.",
    "Keep the EUR 1.20M TARGET2 sweep ready for the 16:00 UTC window.",
  ],
};
