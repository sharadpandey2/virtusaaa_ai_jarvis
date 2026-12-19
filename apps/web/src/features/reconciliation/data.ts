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
