export interface ReconItem {
  id: string;
  account: string;
  source: string;
  expected: number;
  actual: number;
  currency: "USD" | "EUR" | "GBP";
  status: "matched" | "unmatched" | "pending";
  timestampUtc: string;
}

export const RECON_ITEMS: ReconItem[] = [
  {
    id: "REC-101",
    account: "NOSTRO-USD-0014",
    source: "SWIFT MT",
    expected: 42_500_000,
    actual: 37_500_000,
    currency: "USD",
    status: "unmatched",
    timestampUtc: "14:22:08 UTC",
  },
  {
    id: "REC-102",
    account: "NOSTRO-EUR-0089",
    source: "ISO 20022",
    expected: 24_000_000,
    actual: 24_000_000,
    currency: "EUR",
    status: "matched",
    timestampUtc: "14:21:54 UTC",
  },
  {
    id: "REC-103",
    account: "NOSTRO-GBP-0032",
    source: "ISO 20022",
    expected: 14_200_000,
    actual: 13_850_000,
    currency: "GBP",
    status: "pending",
    timestampUtc: "14:21:40 UTC",
  },
  {
    id: "REC-104",
    account: "CUST-USD-0411",
    source: "Ledger",
    expected: 18_400_000,
    actual: 18_400_000,
    currency: "USD",
    status: "matched",
    timestampUtc: "14:22:01 UTC",
  },
];

export const RECON_COPILOT_BRIEF = {
  title: "Reconciliation Desk Briefing",
  summary:
    "Two breaks need analyst action: the USD 5.00M Nostro shortfall on NOSTRO-USD-0014 and the GBP 350K unmatched CHAPS wire on NOSTRO-GBP-0032.",
  actions: [
    "Re-trigger the SAP ERP payment batch sync for the GBP 350K wire.",
    "Link SWIFT MT942 evidence to the USD 5.00M break on NOSTRO-USD-0014.",
    "Close the matched EUR and custody accounts to keep auto-match above 85%.",
  ],
};

/* ------------------------------------------------------------------ */
/* Break queue & false-positive suppression                            */
/* ------------------------------------------------------------------ */

export type BreakCategory =
  | "Amount Mismatch"
  | "Missing Entry"
  | "Timing Gap"
  | "Duplicate";

export type BreakPriority = "P1" | "P2" | "P3";

export interface BreakQueueItem {
  id: string;
  priority: BreakPriority;
  category: BreakCategory;
  account: string;
  bank: string;
  currency: "USD" | "EUR" | "GBP";
  amount: number;
  ledgerRef: string;
  bankRef: string;
  source: string;
  counterparty: string;
  ageMinutes: number;
  cutoffUtc: string;
  slaMinutes: number;
  confidence: number;
  summary: string;
  status: "open" | "suppressed" | "resolved";
}

export const BREAK_QUEUE: BreakQueueItem[] = [
  {
    id: "BRK-2001",
    priority: "P1",
    category: "Amount Mismatch",
    account: "NOSTRO-USD-0014",
    bank: "JPMorgan Chase NY",
    currency: "USD",
    amount: 5_000_000,
    ledgerRef: "LED-88412",
    bankRef: "CS-88412",
    source: "SWIFT MT942",
    counterparty: "Clearstream / Euroclear",
    ageMinutes: 37,
    cutoffUtc: "15:00 UTC",
    slaMinutes: 28,
    confidence: 61,
    summary:
      "Ledger expects USD 42.50M but the statement shows USD 37.50M. The USD 5.00M DvP receipt is not posted.",
    status: "open",
  },
  {
    id: "BRK-2002",
    priority: "P1",
    category: "Missing Entry",
    account: "NOSTRO-GBP-0032",
    bank: "Barclays London",
    currency: "GBP",
    amount: 350_000,
    ledgerRef: "—",
    bankRef: "CHAPS-APEX-77301",
    source: "ISO 20022 camt.054",
    counterparty: "Apex Clearing UK",
    ageMinutes: 17,
    cutoffUtc: "15:30 UTC",
    slaMinutes: 64,
    confidence: 34,
    summary:
      "CHAPS debit of GBP 350K has no matching internal payment order. The SAP ERP batch is out of sync.",
    status: "open",
  },
  {
    id: "BRK-2003",
    priority: "P2",
    category: "Timing Gap",
    account: "NOSTRO-EUR-0089",
    bank: "Deutsche Bank Frankfurt",
    currency: "EUR",
    amount: 1_200_000,
    ledgerRef: "LED-77210",
    bankRef: "TGT2-PEND-0091",
    source: "ISO 20022 camt.052",
    counterparty: "BNP Paribas Paris",
    ageMinutes: 55,
    cutoffUtc: "16:00 UTC",
    slaMinutes: 95,
    confidence: 88,
    summary:
      "Bank statement lags the ledger by one value date. Amount and reference agree; settlement is expected at 15:00 UTC.",
    status: "open",
  },
  {
    id: "BRK-2004",
    priority: "P2",
    category: "Duplicate",
    account: "NOSTRO-USD-0014",
    bank: "JPMorgan Chase NY",
    currency: "USD",
    amount: 2_400_000,
    ledgerRef: "LED-66120",
    bankRef: "MT940-446",
    source: "SWIFT MT940",
    counterparty: "Deutsche Bank Frankfurt",
    ageMinutes: 42,
    cutoffUtc: "15:00 UTC",
    slaMinutes: 40,
    confidence: 92,
    summary:
      "The same payment reference MT940-446 appears twice in the MT940 feed with the same amount and value date.",
    status: "open",
  },
  {
    id: "BRK-2005",
    priority: "P3",
    category: "Timing Gap",
    account: "CUST-USD-0411",
    bank: "Citibank Custody",
    currency: "USD",
    amount: 18_400_000,
    ledgerRef: "LED-55001",
    bankRef: "CITI-STMT-0411",
    source: "Custody Statement",
    counterparty: "Citibank Custody",
    ageMinutes: 10,
    cutoffUtc: "15:00 UTC",
    slaMinutes: 120,
    confidence: 96,
    summary:
      "Custody statement arrived 14 seconds after the ledger cut. Balances agree. Likely a false positive.",
    status: "open",
  },
];

export const PRIORITY_STYLE: Record<BreakPriority, string> = {
  P1: "border-rose-200 bg-rose-50 text-rose-700",
  P2: "border-amber-200 bg-amber-50 text-amber-800",
  P3: "border-sky-100 bg-sky-50 text-slate-700",
};

/* ------------------------------------------------------------------ */
/* Side-by-side matching & resolution                                  */
/* ------------------------------------------------------------------ */

export interface SideRecord {
  ref: string;
  source: string;
  date: string;
  valueDate: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  counterparty: string;
  narrative: string;
}

export interface MatchField {
  field: string;
  ledger: string;
  bank: string;
  matched: boolean;
}

export interface CandidateMatch {
  id: string;
  bankRef: string;
  bankSource: string;
  date: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  confidence: number;
  reasons: string[];
}

export interface MatchWorkspace {
  breakId: string;
  title: string;
  ledger: SideRecord;
  bank: SideRecord;
  fields: MatchField[];
  deterministic: { matched: boolean; rule: string; detail: string };
  candidates: CandidateMatch[];
}

export const MATCH_WORKSPACES: MatchWorkspace[] = [
  {
    breakId: "BRK-2001",
    title: "USD 5.00M DvP receipt not posted on NOSTRO-USD-0014",
    ledger: {
      ref: "LED-88412",
      source: "Internal Ledger (ERP)",
      date: "2026-12-22",
      valueDate: "2026-12-22",
      amount: 5_000_000,
      currency: "USD",
      counterparty: "Clearstream Banking",
      narrative: "Incoming DvP cash receipt #CS-88412",
    },
    bank: {
      ref: "—",
      source: "SWIFT MT942 (JPMorgan NY)",
      date: "2026-12-22",
      valueDate: "2026-12-22",
      amount: 0,
      currency: "USD",
      counterparty: "—",
      narrative: "No cash credit posted for reference CS-88412",
    },
    fields: [
      { field: "Reference", ledger: "LED-88412", bank: "Not found", matched: false },
      { field: "Amount", ledger: "USD 5,000,000", bank: "Not posted", matched: false },
      { field: "Value date", ledger: "2026-12-22", bank: "2026-12-22", matched: true },
      { field: "Counterparty", ledger: "Clearstream Banking", bank: "—", matched: false },
    ],
    deterministic: {
      matched: false,
      rule: "Exact reference + amount + value date",
      detail:
        "No statement line carries reference CS-88412 or LED-88412. No deterministic match exists.",
    },
    candidates: [
      {
        id: "CAND-88412-A",
        bankRef: "EUROCLEAR-CR-5521",
        bankSource: "SWIFT MT942",
        date: "2026-12-22",
        amount: 4_980_000,
        currency: "USD",
        confidence: 72,
        reasons: [
          "Amount is 0.4% below the ledger entry",
          "Same value date",
          "Counterparty in the same custodian group",
        ],
      },
      {
        id: "CAND-88412-B",
        bankRef: "CLEARSTREAM-23-12",
        bankSource: "ISO 20022 camt.052",
        date: "2026-12-23",
        amount: 5_000_000,
        currency: "USD",
        confidence: 58,
        reasons: [
          "Exact amount",
          "Exact counterparty",
          "Value date is one day late",
        ],
      },
    ],
  },
  {
    breakId: "BRK-2002",
    title: "GBP 350K CHAPS debit has no internal payment order",
    ledger: {
      ref: "—",
      source: "Internal Ledger (ERP)",
      date: "2026-12-22",
      valueDate: "2026-12-22",
      amount: 0,
      currency: "GBP",
      counterparty: "—",
      narrative: "No ledger payment order found for this debit",
    },
    bank: {
      ref: "CHAPS-APEX-77301",
      source: "ISO 20022 camt.054",
      date: "2026-12-22",
      valueDate: "2026-12-22",
      amount: 350_000,
      currency: "GBP",
      counterparty: "Apex Clearing UK",
      narrative: "Outgoing CHAPS debit from Barclays London",
    },
    fields: [
      { field: "Reference", ledger: "Not found", bank: "CHAPS-APEX-77301", matched: false },
      { field: "Amount", ledger: "Not posted", bank: "GBP 350,000", matched: false },
      { field: "Value date", ledger: "2026-12-22", bank: "2026-12-22", matched: true },
      { field: "Counterparty", ledger: "—", bank: "Apex Clearing UK", matched: false },
    ],
    deterministic: {
      matched: false,
      rule: "Exact reference + amount + value date",
      detail:
        "The bank debit has no ledger entry. The pending SAP batch ERP-4410 is the nearest candidate.",
    },
    candidates: [
      {
        id: "CAND-77301-A",
        bankRef: "ERP-4410 (pending batch)",
        bankSource: "SAP Treasury",
        date: "2026-12-22",
        amount: 350_000,
        currency: "GBP",
        confidence: 81,
        reasons: [
          "Exact amount",
          "Same value date",
          "Batch ERP-4410 is pending sync",
          "Beneficiary name does not match exactly",
        ],
      },
    ],
  },
  {
    breakId: "BRK-2003",
    title: "EUR 1.20M TARGET2 item lags the ledger by one value date",
    ledger: {
      ref: "LED-77210",
      source: "Internal Ledger (ERP)",
      date: "2026-12-22",
      valueDate: "2026-12-22",
      amount: 1_200_000,
      currency: "EUR",
      counterparty: "BNP Paribas Paris",
      narrative: "Outgoing TARGET2 liquidity sweep",
    },
    bank: {
      ref: "TGT2-PEND-0091",
      source: "ISO 20022 camt.052",
      date: "2026-12-22",
      valueDate: "2026-12-23",
      amount: 1_200_000,
      currency: "EUR",
      counterparty: "BNP Paribas Paris",
      narrative: "Pending TARGET2 debit, expected release 15:00 UTC",
    },
    fields: [
      { field: "Reference", ledger: "LED-77210", bank: "TGT2-PEND-0091", matched: false },
      { field: "Amount", ledger: "EUR 1,200,000", bank: "EUR 1,200,000", matched: true },
      { field: "Value date", ledger: "2026-12-22", bank: "2026-12-23", matched: false },
      { field: "Counterparty", ledger: "BNP Paribas Paris", bank: "BNP Paribas Paris", matched: true },
    ],
    deterministic: {
      matched: false,
      rule: "Exact reference + amount + value date",
      detail:
        "Amount and counterparty match. The one-day value-date difference makes this a timing gap, not an exact match.",
    },
    candidates: [
      {
        id: "CAND-77210-A",
        bankRef: "TGT2-PEND-0091",
        bankSource: "ISO 20022 camt.052",
        date: "2026-12-23",
        amount: 1_200_000,
        currency: "EUR",
        confidence: 88,
        reasons: [
          "Exact amount",
          "Exact counterparty",
          "Pending status with release at 15:00 UTC",
          "Value date differs by one day",
        ],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Root-cause & event threading                                        */
/* ------------------------------------------------------------------ */

export type ThreadSystem =
  | "ERP"
  | "SWIFT"
  | "Payment"
  | "Settlement"
  | "Ledger"
  | "Custodian"
  | "Treasury";

export interface ThreadEvent {
  id: string;
  timestampUtc: string;
  system: ThreadSystem;
  title: string;
  detail: string;
  ref: string;
  status: "ok" | "warning" | "failed";
}

export interface CaseThread {
  caseId: string;
  breakId: string;
  title: string;
  account: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  rootCause: string;
  events: ThreadEvent[];
}

export const CASE_THREADS: CaseThread[] = [
  {
    caseId: "CASE-2041",
    breakId: "BRK-2001",
    title: "USD 5.00M Nostro shortfall — failed DvP delivery",
    account: "NOSTRO-USD-0014",
    amount: 5_000_000,
    currency: "USD",
    rootCause:
      "Root cause: DvP instruction #CS-88412 failed collateral allocation at Clearstream at 13:45 UTC. The cash leg was not released.",
    events: [
      {
        id: "EVT-901",
        timestampUtc: "09:15 UTC",
        system: "ERP",
        title: "Payment instruction created",
        detail: "ERP payment batch ERP-4410 queued for the afternoon settlement cycle.",
        ref: "ERP-4410",
        status: "ok",
      },
      {
        id: "EVT-902",
        timestampUtc: "11:30 UTC",
        system: "Settlement",
        title: "DvP instruction sent to custodian",
        detail: "Instruction #CS-88412 sent to Clearstream for USD 5.00M against securities.",
        ref: "CS-88412",
        status: "ok",
      },
      {
        id: "EVT-903",
        timestampUtc: "13:45 UTC",
        system: "Custodian",
        title: "Collateral allocation failed",
        detail: "Clearstream rejected the collateral allocation. The cash leg was not released.",
        ref: "CS-88412",
        status: "failed",
      },
      {
        id: "EVT-904",
        timestampUtc: "13:47 UTC",
        system: "Ledger",
        title: "Expected cash receipt not posted",
        detail: "Ledger still expects USD 5.00M on NOSTRO-USD-0014 for value date today.",
        ref: "LED-88412",
        status: "warning",
      },
      {
        id: "EVT-905",
        timestampUtc: "13:52 UTC",
        system: "SWIFT",
        title: "MT942 shows shortfall",
        detail: "JPMorgan MT942 shows actual USD 37.50M vs expected USD 42.50M.",
        ref: "MT942-0014",
        status: "warning",
      },
      {
        id: "EVT-906",
        timestampUtc: "14:10 UTC",
        system: "Treasury",
        title: "Repo drawdown suggested",
        detail: "Funding engine suggests USD 5.00M intraday repo drawdown from CUST-USD-0411.",
        ref: "FND-301",
        status: "ok",
      },
    ],
  },
  {
    caseId: "CASE-2042",
    breakId: "BRK-2002",
    title: "GBP 350K unmatched CHAPS debit — ERP batch delay",
    account: "NOSTRO-GBP-0032",
    amount: 350_000,
    currency: "GBP",
    rootCause:
      "Root cause: SAP Treasury batch #ERP-4410 did not sync to the ledger. The bank debit posted before the internal payment order.",
    events: [
      {
        id: "EVT-921",
        timestampUtc: "12:40 UTC",
        system: "ERP",
        title: "Payment batch prepared",
        detail: "SAP Treasury batch ERP-4410 prepared for GBP 350K to Apex Clearing UK.",
        ref: "ERP-4410",
        status: "ok",
      },
      {
        id: "EVT-922",
        timestampUtc: "13:35 UTC",
        system: "ERP",
        title: "Batch sync stalled",
        detail: "ERP-to-ledger sync job did not complete. Ledger received no payment order.",
        ref: "SYNC-4410",
        status: "failed",
      },
      {
        id: "EVT-923",
        timestampUtc: "14:05 UTC",
        system: "Payment",
        title: "CHAPS debit posted at Barclays",
        detail: "Barclays London posted a GBP 350K debit with reference CHAPS-APEX-77301.",
        ref: "CHAPS-APEX-77301",
        status: "warning",
      },
      {
        id: "EVT-924",
        timestampUtc: "14:06 UTC",
        system: "SWIFT",
        title: "camt.054 debit notification received",
        detail: "ISO 20022 camt.054 notification parsed and matched to the bank statement line.",
        ref: "CAMT054-77301",
        status: "ok",
      },
      {
        id: "EVT-925",
        timestampUtc: "14:08 UTC",
        system: "Ledger",
        title: "No matching ledger entry",
        detail: "Break BRK-2002 created because no internal payment order exists.",
        ref: "BRK-2002",
        status: "failed",
      },
    ],
  },
];

export const THREAD_STATUS_STYLE: Record<ThreadEvent["status"], string> = {
  ok: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  failed: "border-rose-200 bg-rose-50 text-rose-700",
};

export const THREAD_SYSTEM_STYLE: Record<ThreadSystem, string> = {
  ERP: "border-violet-200 bg-violet-50 text-violet-700",
  SWIFT: "border-sky-200 bg-sky-50 text-sky-700",
  Payment: "border-cyan-200 bg-cyan-50 text-cyan-700",
  Settlement: "border-indigo-200 bg-indigo-50 text-indigo-700",
  Ledger: "border-slate-200 bg-slate-50 text-slate-700",
  Custodian: "border-amber-200 bg-amber-50 text-amber-800",
  Treasury: "border-pink-200 bg-pink-50 text-pink-700",
};

/* ------------------------------------------------------------------ */
/* Evidence-backed copilot & escalation                                */
/* ------------------------------------------------------------------ */

export interface CopilotCitation {
  id: string;
  source: string;
  reference: string;
  excerpt: string;
  trust: "Verified" | "Linked";
}

export interface CopilotPolicy {
  id: string;
  title: string;
  document: string;
  body: string;
}

export interface CopilotDraft {
  id: string;
  kind: "Bank Inquiry" | "Treasury Escalation";
  recipient: string;
  subject: string;
  body: string;
}

export interface CopilotCase {
  caseId: string;
  breakId: string;
  title: string;
  explanation: string;
  citations: CopilotCitation[];
  policies: CopilotPolicy[];
  drafts: CopilotDraft[];
}

export const COPILOT_CASES: CopilotCase[] = [
  {
    caseId: "CASE-2041",
    breakId: "BRK-2001",
    title: "USD 5.00M Nostro shortfall on NOSTRO-USD-0014",
    explanation:
      "The USD 5.00M DvP receipt #CS-88412 did not post to NOSTRO-USD-0014. Clearstream failed the collateral allocation at 13:45 UTC, so the cash leg was not released. The JPMorgan MT942 shows USD 37.50M actual against USD 42.50M expected. The gap is USD 5.00M and the Fedwire cut-off is 15:00 UTC.",
    citations: [
      {
        id: "CIT-1",
        source: "SWIFT MT942",
        reference: "JPMorgan MT942, 14:05 UTC",
        excerpt:
          "Account NOSTRO-USD-0014 actual balance USD 37,500,000. No credit for reference CS-88412.",
        trust: "Verified",
      },
      {
        id: "CIT-2",
        source: "Ledger",
        reference: "LED-88412",
        excerpt:
          "Expected incoming DvP cash receipt USD 5,000,000, value date 2026-12-22, counterparty Clearstream Banking.",
        trust: "Verified",
      },
      {
        id: "CIT-3",
        source: "Settlement",
        reference: "DvP instruction #CS-88412",
        excerpt:
          "Collateral allocation failed at 13:45 UTC. Cash leg not released to the Nostro account.",
        trust: "Linked",
      },
      {
        id: "CIT-4",
        source: "SOP",
        reference: "Recon SOP §4.2",
        excerpt:
          "Unsettled DvP receipts older than 30 minutes must be escalated to Treasury before the rail cut-off.",
        trust: "Verified",
      },
    ],
    policies: [
      {
        id: "POL-1",
        title: "Intraday Break Escalation Policy",
        document: "Treasury Ops Policy v3.1",
        body: "Breaks above USD 1.00M on a Nostro account must be escalated to the Liquidity Manager before the rail cut-off.",
      },
      {
        id: "POL-2",
        title: "DvP Settlement Exception Handling",
        document: "Custody Ops SOP §4.2",
        body: "Do not post a manual ledger adjustment until the custodian confirms the failed instruction.",
      },
    ],
    drafts: [
      {
        id: "DRF-1",
        kind: "Bank Inquiry",
        recipient: "JPMorgan Chase NY — Nostro Operations",
        subject:
          "Inquiry: DvP instruction #CS-88412 — USD 5.00M cash leg not received on NOSTRO-USD-0014",
        body: "Dear Nostro Operations team,\n\nOur records show an expected incoming DvP cash receipt of USD 5.00M (instruction #CS-88412) for value date 22 Dec 2026 on NOSTRO-USD-0014. Your MT942 at 14:05 UTC shows an actual balance of USD 37.50M with no credit for this reference.\n\nPlease confirm whether Clearstream released the cash leg and share the payment reference if it was sent. Our Fedwire cut-off is 15:00 UTC.\n\nRegards,\nReconciliation Desk",
      },
      {
        id: "DRF-2",
        kind: "Treasury Escalation",
        recipient: "A. Mehta — Liquidity Manager",
        subject:
          "Escalation: USD 5.00M Nostro shortfall — BRK-2001 / EXC-2041 — Fedwire cut-off 15:00 UTC",
        body: "Hi A. Mehta,\n\nBreak BRK-2001 is open on NOSTRO-USD-0014. USD 5.00M DvP receipt #CS-88412 did not post because Clearstream failed the collateral allocation at 13:45 UTC. The account is USD 5.00M below the expected position.\n\nA USD 5.00M intraday repo drawdown (FND-301) is suggested before the 15:00 UTC Fedwire cut-off. Please review and sign off in the Funding & Approval Queue.\n\nRegards,\nReconciliation Desk",
      },
    ],
  },
  {
    caseId: "CASE-2042",
    breakId: "BRK-2002",
    title: "GBP 350K unmatched CHAPS debit on NOSTRO-GBP-0032",
    explanation:
      "Barclays London posted a GBP 350K CHAPS debit with reference CHAPS-APEX-77301 at 14:05 UTC. No internal ledger entry exists. SAP batch ERP-4410 for the same amount and value date is pending sync, and the ledger did not receive the payment order. The CHAPS cut-off is 15:30 UTC.",
    citations: [
      {
        id: "CIT-11",
        source: "ISO 20022",
        reference: "camt.054 notification, 14:05 UTC",
        excerpt:
          "Debit GBP 350,000 on NOSTRO-GBP-0032, reference CHAPS-APEX-77301, counterparty Apex Clearing UK.",
        trust: "Verified",
      },
      {
        id: "CIT-12",
        source: "ERP",
        reference: "SAP batch ERP-4410",
        excerpt:
          "Payment instruction GBP 350,000 prepared at 12:40 UTC. ERP-to-ledger sync did not complete.",
        trust: "Linked",
      },
      {
        id: "CIT-13",
        source: "SOP",
        reference: "Recon SOP §3.4",
        excerpt:
          "Unmatched bank debits on CHAPS must be confirmed with the sending bank before the 15:30 UTC cut-off.",
        trust: "Verified",
      },
    ],
    policies: [
      {
        id: "POL-11",
        title: "Unmatched Bank Debit Procedure",
        document: "Reconciliation Desk SOP §3.4",
        body: "Check the ERP sync log first. If the batch is pending, re-trigger the sync before you contact the bank.",
      },
    ],
    drafts: [
      {
        id: "DRF-11",
        kind: "Bank Inquiry",
        recipient: "Barclays London — CHAPS Operations",
        subject:
          "Inquiry: CHAPS debit GBP 350,000 on NOSTRO-GBP-0032, ref CHAPS-APEX-77301",
        body: "Dear CHAPS Operations team,\n\nYour camt.054 notification shows a GBP 350,000 debit on NOSTRO-GBP-0032 on 22 Dec 2026 with reference CHAPS-APEX-77301. Our ledger has no matching payment order.\n\nPlease confirm the beneficiary details, the sender reference and the release time.\n\nRegards,\nReconciliation Desk",
      },
      {
        id: "DRF-12",
        kind: "Treasury Escalation",
        recipient: "S. Kapoor — Settlements Desk",
        subject:
          "Escalation: GBP 350K unmatched CHAPS debit — BRK-2002 — cut-off 15:30 UTC",
        body: "Hi S. Kapoor,\n\nBreak BRK-2002 is open on NOSTRO-GBP-0032. Barclays posted a GBP 350K CHAPS debit with no internal payment order. SAP batch ERP-4410 is pending sync.\n\nPlease re-trigger the ERP sync and confirm the beneficiary with Apex Clearing UK before the 15:30 UTC CHAPS cut-off.\n\nRegards,\nReconciliation Desk",
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Feedback & outcome capture                                          */
/* ------------------------------------------------------------------ */

export type FeedbackOutcome = "accepted" | "modified" | "rejected";

export interface AnalystDecision {
  id: string;
  breakId: string;
  modelSuggestion: string;
  analystDecision: string;
  outcome: FeedbackOutcome;
  analyst: string;
  timestampUtc: string;
  note: string;
}

export const INITIAL_DECISIONS: AnalystDecision[] = [
  {
    id: "DEC-301",
    breakId: "BRK-2003",
    modelSuggestion: "Timing gap — bank value date is one day later",
    analystDecision: "Timing gap — release at 15:10 UTC and match",
    outcome: "modified",
    analyst: "R. Nair",
    timestampUtc: "14:05 UTC",
    note: "Bank confirmed TARGET2 settlement at 15:00 UTC.",
  },
  {
    id: "DEC-302",
    breakId: "BRK-2005",
    modelSuggestion: "False positive — feeder timing lag",
    analystDecision: "False positive — suppressed",
    outcome: "accepted",
    analyst: "R. Nair",
    timestampUtc: "13:58 UTC",
    note: "Custody feed arrived 14 seconds late. Balances agree.",
  },
  {
    id: "DEC-303",
    breakId: "BRK-2004",
    modelSuggestion: "Duplicate MT940 line — suppress",
    analystDecision: "Duplicate — suppress second line",
    outcome: "accepted",
    analyst: "A. Mehta",
    timestampUtc: "13:52 UTC",
    note: "Same reference MT940-446 appears twice.",
  },
  {
    id: "DEC-304",
    breakId: "BRK-2001",
    modelSuggestion: "Missing DvP cash receipt — likely shortfall",
    analystDecision: "Escalated to Treasury with repo drawdown",
    outcome: "accepted",
    analyst: "R. Nair",
    timestampUtc: "13:50 UTC",
    note: "Linked to EXC-2041 and FND-301.",
  },
];

export const MODEL_METRICS = {
  precision: 87.4,
  recall: 91.2,
  falsePositiveRate: 9.6,
  autoMatchRate: 88.4,
  evaluatedBreaks: 146,
  feedbackCaptured: 38,
  pendingRetraining: 12,
  lastTrained: "14 Dec 2026",
};

export interface RetrainingCandidate {
  id: string;
  model: string;
  change: string;
  samples: number;
  expectedImpact: string;
  status: "queued" | "approved" | "deployed";
}

export const RETRAINING_CANDIDATES: RetrainingCandidate[] = [
  {
    id: "RET-01",
    model: "Reference fuzzy-match scorer",
    change: "Lower reference threshold from 0.82 to 0.78",
    samples: 412,
    expectedImpact: "+2.1% auto-match, about +0.4% false positives",
    status: "queued",
  },
  {
    id: "RET-02",
    model: "Timing-gap classifier",
    change: "Recalibrate value-date tolerance with analyst outcomes",
    samples: 186,
    expectedImpact: "-1.8% false positives",
    status: "approved",
  },
  {
    id: "RET-03",
    model: "Duplicate-line detector",
    change: "Retrain on MT940 and camt.053 duplicate examples",
    samples: 94,
    expectedImpact: "+0.9% recall on duplicate breaks",
    status: "queued",
  },
];
