export type RailType = "RTGS" | "SWIFT" | "Local";

export interface QueueItem {
  id: string;
  railType: RailType;
  rail: string;
  counterparty: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  instructionType: string;
  cutoffUtc: string;
  slaMinutes: number;
  status: "queued" | "validated" | "held" | "pending_approval";
}

export const QUEUE_ITEMS: QueueItem[] = [
  {
    id: "Q-8801",
    railType: "RTGS",
    rail: "Fedwire Funds",
    counterparty: "Clearstream Banking",
    amount: 5_000_000,
    currency: "USD",
    instructionType: "pacs.008 Customer Credit Transfer",
    cutoffUtc: "15:00 UTC",
    slaMinutes: 12,
    status: "held",
  },
  {
    id: "Q-8802",
    railType: "RTGS",
    rail: "CHAPS UK",
    counterparty: "Apex Clearing UK",
    amount: 350_000,
    currency: "GBP",
    instructionType: "pacs.008 Customer Credit Transfer",
    cutoffUtc: "15:30 UTC",
    slaMinutes: 38,
    status: "pending_approval",
  },
  {
    id: "Q-8803",
    railType: "RTGS",
    rail: "TARGET2",
    counterparty: "BNP Paribas Paris",
    amount: 1_200_000,
    currency: "EUR",
    instructionType: "pacs.008 Customer Credit Transfer",
    cutoffUtc: "16:00 UTC",
    slaMinutes: 68,
    status: "validated",
  },
  {
    id: "Q-8804",
    railType: "SWIFT",
    rail: "SWIFT MT103",
    counterparty: "Deutsche Bank Frankfurt",
    amount: 2_400_000,
    currency: "EUR",
    instructionType: "MT103 Single Customer Credit Transfer",
    cutoffUtc: "16:30 UTC",
    slaMinutes: 92,
    status: "queued",
  },
  {
    id: "Q-8805",
    railType: "SWIFT",
    rail: "SWIFT MT202 COV",
    counterparty: "MUFG Bank Tokyo",
    amount: 3_100_000,
    currency: "USD",
    instructionType: "MT202 COV General Financial Institution Transfer",
    cutoffUtc: "17:00 UTC",
    slaMinutes: 118,
    status: "queued",
  },
  {
    id: "Q-8806",
    railType: "Local",
    rail: "Faster Payments UK",
    counterparty: "Barclays London",
    amount: 85_000,
    currency: "GBP",
    instructionType: "Local GBP payment",
    cutoffUtc: "17:30 UTC",
    slaMinutes: 142,
    status: "queued",
  },
  {
    id: "Q-8807",
    railType: "Local",
    rail: "SEPA Instant",
    counterparty: "BNP Paribas Paris",
    amount: 240_000,
    currency: "EUR",
    instructionType: "pacs.008 SEPA Instant",
    cutoffUtc: "18:00 UTC",
    slaMinutes: 185,
    status: "validated",
  },
];

export interface UpstreamFailure {
  id: string;
  category: "Trade Delivery" | "Funding Rejection" | "Correspondent Hold" | "Custodian Hold";
  source: string;
  reference: string;
  account: string;
  accountType: "Nostro" | "Vostro";
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  reportedUtc: string;
  delayMinutes: number;
  downstreamBreak: string;
  detail: string;
  nextStep: string;
  status: "new" | "triage" | "escalated" | "resolved";
}

export const UPSTREAM_FAILURES: UpstreamFailure[] = [
  {
    id: "UPF-301",
    category: "Custodian Hold",
    source: "Clearstream",
    reference: "CS-88412",
    account: "NOSTRO-USD-0014",
    accountType: "Nostro",
    amount: 5_000_000,
    currency: "USD",
    reportedUtc: "13:45 UTC",
    delayMinutes: 37,
    downstreamBreak: "USD 5.00M shortfall on JPMorgan Chase NY Nostro",
    detail:
      "DvP securities instruction failed collateral allocation. The cash leg did not settle, so the Nostro balance is below the ledger expectation.",
    nextStep: "Call the Clearstream settlement desk and confirm collateral re-allocation time.",
    status: "new",
  },
  {
    id: "UPF-302",
    category: "Funding Rejection",
    source: "Internal Treasury",
    reference: "FND-7720",
    account: "NOSTRO-EUR-0089",
    accountType: "Nostro",
    amount: 1_200_000,
    currency: "EUR",
    reportedUtc: "13:58 UTC",
    delayMinutes: 24,
    downstreamBreak: "EUR 1.20M TARGET2 release pending second signature",
    detail:
      "The funding request was rejected by the automated limit check because the intraday line showed stale exposure.",
    nextStep: "Ask the Liquidity Manager to re-submit the funding request after the line refresh.",
    status: "triage",
  },
  {
    id: "UPF-303",
    category: "Trade Delivery",
    source: "Apex Clearing UK",
    reference: "TRD-55901",
    account: "NOSTRO-GBP-0032",
    accountType: "Nostro",
    amount: 350_000,
    currency: "GBP",
    reportedUtc: "14:02 UTC",
    delayMinutes: 20,
    downstreamBreak: "GBP 350K unmatched outgoing wire on Barclays London",
    detail:
      "The counterparty delivered the trade confirmation late. The payment instruction exists, but the SSI reference is missing.",
    nextStep: "Ask the counterparty for the SSI reference and repair the payment instruction.",
    status: "new",
  },
  {
    id: "UPF-304",
    category: "Correspondent Hold",
    source: "Citibank N.A.",
    reference: "COR-2209",
    account: "VOSTRO-EUR-0412",
    accountType: "Vostro",
    amount: 2_400_000,
    currency: "EUR",
    reportedUtc: "14:10 UTC",
    delayMinutes: 12,
    downstreamBreak: "EUR 2.40M incoming credit held for screening review",
    detail:
      "The correspondent placed a compliance hold on an incoming EUR credit. The Vostro balance is not credited yet.",
    nextStep: "Send the trade and invoice documents to the correspondent screening team.",
    status: "triage",
  },
];

export type DispositionKind = "True Break" | "Benign Delay";
export type RoutedTeam = "Treasury" | "Cash Reconciliation";

export interface DispositionItem {
  id: string;
  anomalyType: "Duplicate" | "Timing Mismatch" | "Partial Settlement";
  reference: string;
  counterparty: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  modelScore: number;
  modelReason: string;
  suggestedDisposition: DispositionKind;
  suggestedTeam: RoutedTeam;
  status: "pending" | "true_break" | "benign_delay" | "escalated";
  assignedTeam: RoutedTeam;
}

export const DISPOSITION_ITEMS: DispositionItem[] = [
  {
    id: "DSP-501",
    anomalyType: "Duplicate",
    reference: "SWIFT MT103 / PAY-7104",
    counterparty: "Deutsche Bank Frankfurt",
    amount: 2_400_000,
    currency: "EUR",
    modelScore: 0.94,
    modelReason:
      "Two outgoing messages share the same end-to-end ID and amount within 40 seconds.",
    suggestedDisposition: "True Break",
    suggestedTeam: "Treasury",
    status: "pending",
    assignedTeam: "Treasury",
  },
  {
    id: "DSP-502",
    anomalyType: "Timing Mismatch",
    reference: "camt.054 / SAP ERP-4410",
    counterparty: "Apex Clearing UK",
    amount: 350_000,
    currency: "GBP",
    modelScore: 0.81,
    modelReason:
      "Statement debit posted before the internal payment batch sync. The ERP feed is 26.5s behind its SLA.",
    suggestedDisposition: "Benign Delay",
    suggestedTeam: "Cash Reconciliation",
    status: "pending",
    assignedTeam: "Cash Reconciliation",
  },
  {
    id: "DSP-503",
    anomalyType: "Partial Settlement",
    reference: "pacs.008 / REL-401",
    counterparty: "BNP Paribas Paris",
    amount: 1_200_000,
    currency: "EUR",
    modelScore: 0.76,
    modelReason:
      "Settlement amount is EUR 1.20M against an instructed EUR 1.50M. The residual EUR 0.30M is not in the queue.",
    suggestedDisposition: "True Break",
    suggestedTeam: "Treasury",
    status: "pending",
    assignedTeam: "Treasury",
  },
  {
    id: "DSP-504",
    anomalyType: "Timing Mismatch",
    reference: "MT942 / NOSTRO-USD-0014",
    counterparty: "Clearstream / Euroclear",
    amount: 5_000_000,
    currency: "USD",
    modelScore: 0.88,
    modelReason:
      "Interim statement balance is 5 minutes older than the ledger snapshot during the DvP failure window.",
    suggestedDisposition: "True Break",
    suggestedTeam: "Cash Reconciliation",
    status: "pending",
    assignedTeam: "Cash Reconciliation",
  },
];

export type RemediationActionType =
  | "Payment Repair"
  | "Instruction Amendment"
  | "Recall / Cancellation"
  | "Funding Escalation";

export interface RemediationAction {
  id: string;
  actionType: RemediationActionType;
  reference: string;
  counterparty: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  description: string;
  requiredRole: string;
  status: "draft" | "awaiting_first_signoff" | "awaiting_second_signoff" | "ready_for_handoff";
  firstSigner: string | null;
  firstSignerId?: string | null;
  secondSigner: string | null;
  secondSignerId?: string | null;
}

export const REMEDIATION_ACTIONS: RemediationAction[] = [
  {
    id: "REM-601",
    actionType: "Payment Repair",
    reference: "PAY-7103 / Q-8802",
    counterparty: "Apex Clearing UK",
    amount: 350_000,
    currency: "GBP",
    description: "Add missing SSI reference TRD-55901 to the CHAPS payment instruction.",
    requiredRole: "Treasury Operations Specialist",
    status: "draft",
    firstSigner: null,
    secondSigner: null,
  },
  {
    id: "REM-602",
    actionType: "Instruction Amendment",
    reference: "REL-401 / Q-8803",
    counterparty: "BNP Paribas Paris",
    amount: 1_200_000,
    currency: "EUR",
    description: "Amend beneficiary account in the TARGET2 release to match the SSI file.",
    requiredRole: "Treasury Operations Specialist",
    status: "awaiting_first_signoff",
    firstSigner: null,
    secondSigner: null,
  },
  {
    id: "REM-603",
    actionType: "Recall / Cancellation",
    reference: "PAY-7104 / DSP-501",
    counterparty: "Deutsche Bank Frankfurt",
    amount: 2_400_000,
    currency: "EUR",
    description: "Request recall of the duplicate SWIFT MT103 before the correspondent processes it.",
    requiredRole: "Treasury Operations Specialist",
    status: "awaiting_second_signoff",
    firstSigner: "S. Kapoor",
    secondSigner: null,
  },
  {
    id: "REM-604",
    actionType: "Funding Escalation",
    reference: "FND-7720 / UPF-302",
    counterparty: "Internal Treasury",
    amount: 1_200_000,
    currency: "EUR",
    description: "Escalate the rejected funding request to the Liquidity Manager for re-approval.",
    requiredRole: "Liquidity Manager",
    status: "draft",
    firstSigner: null,
    secondSigner: null,
  },
];

export type ReferenceStandard =
  | "camt.052"
  | "camt.053"
  | "camt.054"
  | "MT940"
  | "MT942"
  | "pacs.008"
  | "Ledger ID";

export interface EvidenceReference {
  id: string;
  standard: ReferenceStandard;
  source: string;
  excerpt: string;
  matchesClaim: boolean;
}

export interface BriefingClaim {
  id: string;
  briefingId: string;
  briefingTitle: string;
  caseReference: string;
  claim: string;
  conclusion: string;
  references: EvidenceReference[];
  status: "unverified" | "verified" | "discrepancy";
  reasonCode: string | null;
}

export const BRIEFING_CLAIMS: BriefingClaim[] = [
  {
    id: "EVD-701",
    briefingId: "BRF-9001",
    briefingTitle: "Nostro shortfall briefing — NOSTRO-USD-0014",
    caseReference: "EXC-2041 / UPF-301",
    claim:
      "JPMorgan Chase NY Nostro is USD 5.00M below the expected intraday balance because DvP instruction CS-88412 did not settle.",
    conclusion: "Upstream custodian hold caused the downstream Nostro break.",
    references: [
      {
        id: "REF-1",
        standard: "MT942",
        source: "SWIFT Alliance / JPMorgan Chase NY",
        excerpt: "Interim statement 14:05 UTC: actual balance USD 37,500,000.00.",
        matchesClaim: true,
      },
      {
        id: "REF-2",
        standard: "Ledger ID",
        source: "SAP / Kyriba Ledger",
        excerpt: "Expected balance USD 42,500,000.00 on NOSTRO-USD-0014 at 14:00 UTC.",
        matchesClaim: true,
      },
      {
        id: "REF-3",
        standard: "camt.054",
        source: "Clearstream debit notification",
        excerpt: "Instruction CS-88412 pending collateral allocation since 13:45 UTC.",
        matchesClaim: true,
      },
    ],
    status: "unverified",
    reasonCode: null,
  },
  {
    id: "EVD-702",
    briefingId: "BRF-9002",
    briefingTitle: "GBP unmatched wire briefing — Barclays London",
    caseReference: "EXC-2042 / UPF-303",
    claim:
      "The GBP 350K CHAPS debit is a benign timing mismatch caused by a delayed SAP ERP batch sync.",
    conclusion: "Benign delay. Suppress the alert if the ERP batch posts within 30 minutes.",
    references: [
      {
        id: "REF-4",
        standard: "camt.054",
        source: "Barclays London debit notification",
        excerpt: "Debit of GBP 350,000.00 posted 14:05 UTC with reference APEX-TRD-55901.",
        matchesClaim: true,
      },
      {
        id: "REF-5",
        standard: "Ledger ID",
        source: "SAP Treasury / batch ERP-4410",
        excerpt: "Batch ERP-4410 still queued at 14:18 UTC. Feed latency 26.5s.",
        matchesClaim: true,
      },
      {
        id: "REF-6",
        standard: "MT940",
        source: "Barclays London end-of-day statement (previous day)",
        excerpt: "Opening balance GBP 13,900,000.00. No entry for APEX-TRD-55901.",
        matchesClaim: false,
      },
    ],
    status: "unverified",
    reasonCode: null,
  },
  {
    id: "EVD-703",
    briefingId: "BRF-9003",
    briefingTitle: "EUR duplicate payment briefing — Deutsche Bank Frankfurt",
    caseReference: "DSP-501 / REM-603",
    claim:
      "Two pacs.008 messages for EUR 2.40M carry the same end-to-end ID UETR-8841-77 and both are in the outbound queue.",
    conclusion: "True break. Request recall of the duplicate message.",
    references: [
      {
        id: "REF-7",
        standard: "pacs.008",
        source: "Outbound payment queue",
        excerpt: "pacs.008 #1 UETR-8841-77, EUR 2,400,000.00, status released.",
        matchesClaim: true,
      },
      {
        id: "REF-8",
        standard: "pacs.008",
        source: "Outbound payment queue",
        excerpt: "pacs.008 #2 UETR-8841-77, EUR 2,400,000.00, status queued.",
        matchesClaim: true,
      },
      {
        id: "REF-9",
        standard: "camt.052",
        source: "Deutsche Bank intraday account report",
        excerpt: "No debit yet for UETR-8841-77 as of 14:20 UTC.",
        matchesClaim: true,
      },
    ],
    status: "unverified",
    reasonCode: null,
  },
];

export interface PatternTag {
  id: string;
  counterparty: string;
  rail: string;
  patternType: "Settlement Lag" | "Holiday Quirk" | "Cut-off Quirk";
  observation: string;
  averageLagMinutes: number;
  occurrences: number;
  proposedChange:
    | "Matching tolerance"
    | "Alert suppression rule"
    | "Retraining dataset";
  currentValue: string;
  proposedValue: string;
  status: "proposed" | "applied" | "rejected";
}

export const PATTERN_TAGS: PatternTag[] = [
  {
    id: "PAT-801",
    counterparty: "Apex Clearing UK",
    rail: "CHAPS UK",
    patternType: "Settlement Lag",
    observation:
      "Payment instruction arrives 20 to 30 minutes after the CHAPS statement debit during the SAP batch window.",
    averageLagMinutes: 24,
    occurrences: 7,
    proposedChange: "Matching tolerance",
    currentValue: "15 min",
    proposedValue: "35 min",
    status: "proposed",
  },
  {
    id: "PAT-802",
    counterparty: "Clearstream / Euroclear",
    rail: "SWIFT MT / DvP",
    patternType: "Cut-off Quirk",
    observation:
      "DvP cash legs after 13:30 UTC often slip to the next settlement cycle on the last business day of the month.",
    averageLagMinutes: 45,
    occurrences: 4,
    proposedChange: "Alert suppression rule",
    currentValue: "Alert at once",
    proposedValue: "Suppress 45 min on month-end",
    status: "proposed",
  },
  {
    id: "PAT-803",
    counterparty: "BNP Paribas Paris",
    rail: "TARGET2",
    patternType: "Holiday Quirk",
    observation:
      "French public holidays delay release confirmations. The counterparty still expects same-day value.",
    averageLagMinutes: 32,
    occurrences: 3,
    proposedChange: "Retraining dataset",
    currentValue: "Not in dataset",
    proposedValue: "Add as benign-delay label",
    status: "proposed",
  },
  {
    id: "PAT-804",
    counterparty: "MUFG Bank Tokyo",
    rail: "SWIFT MT202 COV",
    patternType: "Cut-off Quirk",
    observation:
      "Japan holiday shifts overlap with the London afternoon. Confirmations arrive after the SWIFT cut-off.",
    averageLagMinutes: 55,
    occurrences: 5,
    proposedChange: "Alert suppression rule",
    currentValue: "Alert at once",
    proposedValue: "Suppress on Japan holidays",
    status: "applied",
  },
];
