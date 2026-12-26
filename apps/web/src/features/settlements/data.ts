export interface ReleaseItem {
  id: string;
  rail: string;
  counterparty: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  cutoffUtc: string;
  status: "pending_dual_control" | "released";
}

export const INITIAL_RELEASES: ReleaseItem[] = [
  {
    id: "REL-401",
    rail: "TARGET2",
    counterparty: "BNP Paribas Paris",
    amount: 1_200_000,
    currency: "EUR",
    cutoffUtc: "16:00 UTC",
    status: "pending_dual_control",
  },
  {
    id: "REL-402",
    rail: "CHAPS UK",
    counterparty: "Apex Clearing UK",
    amount: 350_000,
    currency: "GBP",
    cutoffUtc: "15:30 UTC",
    status: "pending_dual_control",
  },
];

export interface PaymentInstruction {
  id: string;
  rail: string;
  beneficiary: string;
  corridor: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  valueDate: string;
  status: "queued" | "validated" | "released" | "held";
}

export const PAYMENT_INSTRUCTIONS: PaymentInstruction[] = [
  {
    id: "PAY-7101",
    rail: "Fedwire Funds",
    beneficiary: "Clearstream Banking",
    corridor: "USD → USD",
    amount: 5_000_000,
    currency: "USD",
    valueDate: "18 Dec 2026",
    status: "held",
  },
  {
    id: "PAY-7102",
    rail: "TARGET2",
    beneficiary: "BNP Paribas Paris",
    corridor: "EUR → EUR",
    amount: 1_200_000,
    currency: "EUR",
    valueDate: "18 Dec 2026",
    status: "validated",
  },
  {
    id: "PAY-7103",
    rail: "CHAPS UK",
    beneficiary: "Apex Clearing UK",
    corridor: "GBP → GBP",
    amount: 350_000,
    currency: "GBP",
    valueDate: "18 Dec 2026",
    status: "queued",
  },
  {
    id: "PAY-7104",
    rail: "SWIFT MT103",
    beneficiary: "Deutsche Bank Frankfurt",
    corridor: "EUR → USD",
    amount: 2_400_000,
    currency: "EUR",
    valueDate: "18 Dec 2026",
    status: "released",
  },
];

export interface CorridorSweep {
  id: string;
  corridor: string;
  sourceAccount: string;
  targetAccount: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  status: "ready" | "scheduled" | "executed";
}

export const CORRIDOR_SWEEPS: CorridorSweep[] = [
  {
    id: "SWP-201",
    corridor: "EUR → USD",
    sourceAccount: "NOSTRO-EUR-0089",
    targetAccount: "NOSTRO-USD-0014",
    amount: 2_400_000,
    currency: "EUR",
    status: "ready",
  },
  {
    id: "SWP-202",
    corridor: "GBP → EUR",
    sourceAccount: "NOSTRO-GBP-0032",
    targetAccount: "NOSTRO-EUR-0089",
    amount: 850_000,
    currency: "GBP",
    status: "scheduled",
  },
];

export const SETTLEMENTS_COPILOT_BRIEF = {
  title: "Settlements Desk Briefing",
  summary:
    "Two releases wait for dual control before cut-off. The TARGET2 release has 98 minutes left and the CHAPS release has 68 minutes left.",
  actions: [
    "Approve REL-401 on TARGET2 before 16:00 UTC.",
    "Approve REL-402 on CHAPS UK before 15:30 UTC.",
    "Start the ready EUR → USD corridor sweep SWP-201 after release.",
  ],
};
