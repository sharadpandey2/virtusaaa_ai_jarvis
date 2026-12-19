export const CHAIN_STEPS = [
  {
    stage: "Upstream Event",
    title: "DvP Securities Delivery #CS-88412 Failed",
    detail: "Clearstream collateral allocation failed at 13:45 UTC",
    tone: "border-amber-200 bg-amber-50 text-amber-900",
  },
  {
    stage: "Settlement Impact",
    title: "Expected Cash Receipt Delayed",
    detail: "USD 5.00M incoming leg missed 14:00 UTC window",
    tone: "border-sky-100 bg-sky-50/70 text-slate-900",
  },
  {
    stage: "Cash Break",
    title: "NOSTRO-USD-0014 Shortfall (USD 5.00M)",
    detail: "JPMorgan Chase NY actual USD 37.50M vs. expected USD 42.50M",
    tone: "border-rose-200 bg-rose-50 text-rose-900",
  },
];

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  resource: string;
  hash: string;
  timestampUtc: string;
}

export const AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "AUD-9904",
    actor: "audit-compliance-service",
    action: "BCBS_248_SNAPSHOT_RECORDED",
    resource: "NOSTRO-USD-0014",
    hash: "8f4e2a19c7b0...44d1",
    timestampUtc: "14:22:08 UTC",
  },
  {
    id: "AUD-9903",
    actor: "alert-case-service",
    action: "EXCEPTION_ROUTED_TO_TREASURY",
    resource: "EXC-2041",
    hash: "3c91b704e112...9a82",
    timestampUtc: "14:20:11 UTC",
  },
  {
    id: "AUD-9902",
    actor: "ingestion-service",
    action: "SWIFT_MT942_NORMALIZED",
    resource: "NOSTRO-USD-0014",
    hash: "1a7d55e8b204...7c09",
    timestampUtc: "14:18:45 UTC",
  },
];

export interface ComplianceControl {
  id: string;
  framework: string;
  requirement: string;
  owner: string;
  status: "compliant" | "attention" | "breach";
  lastCheckUtc: string;
}

export const COMPLIANCE_CONTROLS: ComplianceControl[] = [
  {
    id: "CTL-248-01",
    framework: "BCBS 248",
    requirement: "Daily maximum intraday liquidity usage is recorded and reported.",
    owner: "Risk Office",
    status: "compliant",
    lastCheckUtc: "14:22 UTC",
  },
  {
    id: "CTL-248-02",
    framework: "BCBS 248",
    requirement: "Available intraday liquidity at start of day is monitored per correspondent.",
    owner: "Treasury Front Office",
    status: "compliant",
    lastCheckUtc: "14:20 UTC",
  },
  {
    id: "CTL-248-03",
    framework: "BCBS 248",
    requirement: "Time-specific payment obligations are tracked against market cut-offs.",
    owner: "Settlements",
    status: "attention",
    lastCheckUtc: "14:18 UTC",
  },
  {
    id: "CTL-248-04",
    framework: "BCBS 248",
    requirement: "Intraday credit lines from correspondent banks are reported daily.",
    owner: "Risk Office",
    status: "breach",
    lastCheckUtc: "14:15 UTC",
  },
  {
    id: "CTL-ISO-05",
    framework: "ISO 20022",
    requirement: "camt.052 and camt.053 statements are ingested within 30 seconds.",
    owner: "Reconciliation",
    status: "compliant",
    lastCheckUtc: "14:22 UTC",
  },
];

export const RISK_COPILOT_BRIEF = {
  title: "Risk & Control Briefing",
  summary:
    "One BCBS 248 control is in breach: intraday credit line reporting is not complete for today. The USD 5.00M shortfall is the main exposure driver.",
  actions: [
    "Escalate CTL-248-04 credit line reporting breach to the Risk Office.",
    "Verify the SHA-256 audit chain for the USD 5.00M shortfall case.",
    "Review the time-specific payment obligation control CTL-248-03.",
  ],
};
