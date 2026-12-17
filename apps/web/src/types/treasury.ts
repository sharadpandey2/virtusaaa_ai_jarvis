export type SeverityLevel = "critical" | "warning" | "healthy";

export type ExceptionSeverity = "critical" | "high" | "medium" | "low";

export type ExceptionStatus = "open" | "in_review" | "resolved" | "escalated";

export interface CurrencyPosition {
  id: string;
  currency: "USD" | "EUR" | "GBP" | "JPY";
  bank: string;
  accountNumber: string;
  accountType: "Nostro" | "Vostro" | "Custodian";
  expectedBalance: number;
  actualBalance: number;
  liquidityBuffer: number;
  availableLiquidity: number;
  usdEquivalent: number;
  lastUpdatedUtc: string;
}

export interface IntradayPoint {
  time: string;
  expected: number;
  actual: number | null;
  forecast: number | null;
  bandLow: number | null;
  bandHigh: number | null;
}

export interface TreasuryException {
  id: string;
  incidentGroupId: string;
  title: string;
  severity: ExceptionSeverity;
  status: ExceptionStatus;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  type: "Shortfall" | "Unmatched Break" | "Cut-off Risk" | "Velocity Anomaly";
  counterparty: string;
  cutoffTimeUtc: string;
  owner: string;
  department: "Treasury" | "Operations" | "Settlements" | "Risk";
  slaRemainingMinutes: number;
  summary: string;
  financialImpact: string;
  probableCause: string;
  evidence: string[];
  recommendedSteps: string[];
}

export interface CutoffWindow {
  id: string;
  rail: string;
  currency: string;
  cutoffUtc: string;
  minutesRemaining: number;
  pendingAmount: number;
  status: SeverityLevel;
}

export interface DataFeedHealth {
  id: string;
  source: string;
  standard: string;
  latencySeconds: number;
  slaTargetSeconds: number;
  autoMatchRate: number;
  status: SeverityLevel;
  lastHeartbeatUtc: string;
}
