import type {
  CurrencyPosition,
  CutoffWindow,
  DataFeedHealth,
  IntradayPoint,
  TreasuryException,
} from "@/types/treasury";

export const SAMPLE_POSITIONS: CurrencyPosition[] = [
  {
    id: "pos-usd-jpm",
    currency: "USD",
    bank: "JPMorgan Chase NY",
    accountNumber: "NOSTRO-USD-0014",
    accountType: "Nostro",
    expectedBalance: 42_500_000,
    actualBalance: 37_500_000,
    liquidityBuffer: 10_000_000,
    availableLiquidity: 27_500_000,
    usdEquivalent: 37_500_000,
    lastUpdatedUtc: "14:22:08 UTC",
  },
  {
    id: "pos-eur-db",
    currency: "EUR",
    bank: "Deutsche Bank Frankfurt",
    accountNumber: "NOSTRO-EUR-0089",
    accountType: "Nostro",
    expectedBalance: 24_000_000,
    actualBalance: 24_000_000,
    liquidityBuffer: 5_000_000,
    availableLiquidity: 19_000_000,
    usdEquivalent: 25_920_000,
    lastUpdatedUtc: "14:21:54 UTC",
  },
  {
    id: "pos-gbp-barc",
    currency: "GBP",
    bank: "Barclays London",
    accountNumber: "NOSTRO-GBP-0032",
    accountType: "Nostro",
    expectedBalance: 14_200_000,
    actualBalance: 13_850_000,
    liquidityBuffer: 3_000_000,
    availableLiquidity: 10_850_000,
    usdEquivalent: 17_589_500,
    lastUpdatedUtc: "14:21:40 UTC",
  },
  {
    id: "pos-usd-citi",
    currency: "USD",
    bank: "Citibank Custody",
    accountNumber: "CUST-USD-0411",
    accountType: "Custodian",
    expectedBalance: 18_400_000,
    actualBalance: 18_400_000,
    liquidityBuffer: 4_000_000,
    availableLiquidity: 14_400_000,
    usdEquivalent: 18_400_000,
    lastUpdatedUtc: "14:22:01 UTC",
  },
];

export const SAMPLE_EXCEPTIONS: TreasuryException[] = [
  {
    id: "EXC-2041",
    incidentGroupId: "INC-901",
    title: "USD 5.00M Nostro Shortfall — Failed DvP Securities Delivery",
    severity: "critical",
    status: "open",
    amount: 5_000_000,
    currency: "USD",
    type: "Shortfall",
    counterparty: "Clearstream / Euroclear",
    cutoffTimeUtc: "15:00 UTC",
    owner: "A. Mehta",
    department: "Treasury",
    slaRemainingMinutes: 28,
    summary:
      "JPMorgan Chase NY Nostro (NOSTRO-USD-0014) is USD 5.00M below expected intraday position due to an unsettled DvP securities delivery.",
    financialImpact: "USD 5,000,000 intraday shortfall; potential Fedwire overdraft fee if unresolved before 15:00 UTC.",
    probableCause:
      "Upstream custodian settlement instruction #CS-88412 failed collateral allocation at 13:45 UTC.",
    evidence: [
      "SWIFT MT942 interim statement shows actual balance USD 37.50M vs. ledger expected USD 42.50M.",
      "Neo4j root-cause graph links DvP leg #CS-88412 to NOSTRO-USD-0014.",
    ],
    recommendedSteps: [
      "Initiate USD 5.00M intraday repo drawdown from Citibank Custody.",
      "Confirm collateral re-allocation with Clearstream desk.",
    ],
  },
  {
    id: "EXC-2042",
    incidentGroupId: "INC-902",
    title: "GBP 350K Unmatched Outgoing Wire — Barclays London",
    severity: "high",
    status: "in_review",
    amount: 350_000,
    currency: "GBP",
    type: "Unmatched Break",
    counterparty: "Apex Clearing UK",
    cutoffTimeUtc: "15:30 UTC",
    owner: "R. Nair",
    department: "Operations",
    slaRemainingMinutes: 64,
    summary:
      "CHAPS debit of GBP 350,000 posted on Barclays statement without a matching internal TMS payment order.",
    financialImpact: "GBP 350,000 (USD 444,500 eq.) unallocated cash break.",
    probableCause: "Delayed ERP payment batch sync from SAP Treasury module.",
    evidence: [
      "ISO 20022 camt.054 debit notification received at 14:05 UTC.",
      "SAP payment batch #ERP-4410 pending confirmation.",
    ],
    recommendedSteps: [
      "Re-trigger SAP ERP payment batch sync.",
      "Verify beneficiary reference with Apex Clearing UK.",
    ],
  },
  {
    id: "EXC-2043",
    incidentGroupId: "INC-903",
    title: "EUR 1.20M TARGET2 Cut-off Proximity Alert",
    severity: "medium",
    status: "open",
    amount: 1_200_000,
    currency: "EUR",
    type: "Cut-off Risk",
    counterparty: "BNP Paribas Paris",
    cutoffTimeUtc: "16:00 UTC",
    owner: "S. Kapoor",
    department: "Settlements",
    slaRemainingMinutes: 95,
    summary:
      "Outbound EUR 1.20M liquidity sweep awaiting dual-control release ahead of TARGET2 16:00 UTC cut-off.",
    financialImpact: "EUR 1,200,000 delayed corridor settlement; CSDR penalty risk.",
    probableCause: "Secondary approver signature pending in Settlements queue.",
    evidence: [
      "pacs.008 message queued in Settlements release buffer.",
    ],
    recommendedSteps: [
      "Complete dual-control approval before 15:45 UTC.",
    ],
  },
];

export const SAMPLE_INTRADAY_SERIES: IntradayPoint[] = [
  { time: "08:00", expected: 94.0, actual: 94.0, forecast: null, bandLow: null, bandHigh: null },
  { time: "09:30", expected: 96.5, actual: 96.2, forecast: null, bandLow: null, bandHigh: null },
  { time: "11:00", expected: 98.2, actual: 97.9, forecast: null, bandLow: null, bandHigh: null },
  { time: "12:30", expected: 101.0, actual: 99.8, forecast: null, bandLow: null, bandHigh: null },
  { time: "14:00", expected: 99.1, actual: 99.41, forecast: 99.41, bandLow: 98.2, bandHigh: 100.6 },
  { time: "15:30", expected: 102.4, actual: null, forecast: 96.8, bandLow: 94.1, bandHigh: 99.5 },
  { time: "17:00", expected: 104.0, actual: null, forecast: 101.2, bandLow: 97.8, bandHigh: 104.6 },
];

export const SAMPLE_CUTOFFS: CutoffWindow[] = [
  {
    id: "cut-fedwire",
    rail: "Fedwire Funds",
    currency: "USD",
    cutoffUtc: "15:00 UTC",
    minutesRemaining: 38,
    pendingAmount: 5_000_000,
    status: "critical",
  },
  {
    id: "cut-chaps",
    rail: "CHAPS UK",
    currency: "GBP",
    cutoffUtc: "15:30 UTC",
    minutesRemaining: 68,
    pendingAmount: 350_000,
    status: "warning",
  },
  {
    id: "cut-target2",
    rail: "TARGET2",
    currency: "EUR",
    cutoffUtc: "16:00 UTC",
    minutesRemaining: 98,
    pendingAmount: 1_200_000,
    status: "healthy",
  },
];

export const SAMPLE_FEEDS: DataFeedHealth[] = [
  {
    id: "feed-swift",
    source: "SWIFT Alliance",
    standard: "MT940 / MT942 / MT950",
    latencySeconds: 14.2,
    slaTargetSeconds: 30,
    autoMatchRate: 88.4,
    status: "healthy",
    lastHeartbeatUtc: "14:22:05 UTC",
  },
  {
    id: "feed-iso",
    source: "ISO 20022 Clearing",
    standard: "camt.052 / camt.053 / pacs.008",
    latencySeconds: 11.8,
    slaTargetSeconds: 30,
    autoMatchRate: 91.2,
    status: "healthy",
    lastHeartbeatUtc: "14:22:07 UTC",
  },
  {
    id: "feed-erp",
    source: "SAP / Kyriba Ledger",
    standard: "ERP / TMS API",
    latencySeconds: 26.5,
    slaTargetSeconds: 30,
    autoMatchRate: 83.1,
    status: "warning",
    lastHeartbeatUtc: "14:21:48 UTC",
  },
];

export function computeOverviewTotals(
  positions: CurrencyPosition[],
  exceptions: TreasuryException[],
  feeds: DataFeedHealth[],
) {
  const totalCashUsd = positions.reduce((sum, p) => sum + p.usdEquivalent, 0);
  const totalBufferUsd = positions.reduce((sum, p) => {
    const rate = p.actualBalance > 0 ? p.usdEquivalent / p.actualBalance : 1;
    return sum + p.liquidityBuffer * rate;
  }, 0);
  const availableLiquidityUsd = totalCashUsd - totalBufferUsd;
  const projectedShortfallUsd = exceptions
    .filter((e) => e.type === "Shortfall" && e.status !== "resolved")
    .reduce((sum, e) => sum + e.amount, 0);
  const openExceptions = exceptions.filter((e) => e.status !== "resolved").length;
  const criticalExceptions = exceptions.filter(
    (e) => e.severity === "critical" && e.status !== "resolved",
  ).length;
  const avgAutoMatchRate =
    feeds.length > 0
      ? feeds.reduce((sum, f) => sum + f.autoMatchRate, 0) / feeds.length
      : 0;

  return {
    totalCashUsd,
    availableLiquidityUsd,
    projectedShortfallUsd,
    openExceptions,
    criticalExceptions,
    avgAutoMatchRate,
  };
}

export function formatCurrencyCompact(value: number, currency = "USD"): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    return `${sign}${currency} ${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${currency} ${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}${currency} ${abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
