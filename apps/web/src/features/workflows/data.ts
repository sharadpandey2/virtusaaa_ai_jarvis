import type { TreasuryException } from "@/types/treasury";

export interface WorkflowCase {
  caseId: string;
  exceptionId: string;
  routedTeam: string;
  owner: string;
  summary: string;
  exposure: number;
  currency: "USD" | "EUR" | "GBP";
  slaRemainingMinutes: number;
  stage: "triage" | "investigation" | "approval" | "closed";
}

export function buildWorkflowQueue(exceptions: TreasuryException[]): WorkflowCase[] {
  return exceptions.map((exc) => ({
    caseId: `WF-${exc.id.replace("EXC-", "")}`,
    exceptionId: exc.id,
    routedTeam: exc.department,
    owner: exc.owner,
    summary: exc.title,
    exposure: exc.amount,
    currency: exc.currency,
    slaRemainingMinutes: exc.slaRemainingMinutes,
    stage:
      exc.status === "resolved"
        ? "closed"
        : exc.status === "escalated"
          ? "approval"
          : exc.status === "in_review"
            ? "investigation"
            : "triage",
  }));
}

export interface WorkflowNotification {
  id: string;
  title: string;
  detail: string;
  audience: string;
  severity: "critical" | "warning" | "info";
  timestampUtc: string;
}

export const WORKFLOW_NOTIFICATIONS: WorkflowNotification[] = [
  {
    id: "NTF-501",
    title: "USD 5.00M Nostro shortfall on NOSTRO-USD-0014",
    detail: "Fedwire cut-off is at 15:00 UTC. A repo drawdown is suggested.",
    audience: "Liquidity Manager",
    severity: "critical",
    timestampUtc: "14:22 UTC",
  },
  {
    id: "NTF-502",
    title: "GBP 350K unmatched CHAPS wire needs investigation",
    detail: "The SAP ERP payment batch sync is delayed for Apex Clearing UK.",
    audience: "Recon Analyst",
    severity: "warning",
    timestampUtc: "14:18 UTC",
  },
  {
    id: "NTF-503",
    title: "REL-401 awaits dual-control approval before 16:00 UTC",
    detail: "TARGET2 release for BNP Paribas Paris is pending second signature.",
    audience: "Treasury Ops",
    severity: "warning",
    timestampUtc: "14:12 UTC",
  },
  {
    id: "NTF-504",
    title: "BCBS 248 control CTL-248-04 is in breach",
    detail: "Intraday credit line reporting is not complete for today.",
    audience: "Risk Controller",
    severity: "critical",
    timestampUtc: "14:15 UTC",
  },
  {
    id: "NTF-505",
    title: "SWIFT MT942 statement ingested for NOSTRO-USD-0014",
    detail: "Statement normalized and linked to the open break.",
    audience: "All roles",
    severity: "info",
    timestampUtc: "14:05 UTC",
  },
];
