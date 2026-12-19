export interface FundingOption {
  id: string;
  facility: string;
  sourceAccount: string;
  targetAccount: string;
  amount: number;
  currency: "USD" | "EUR" | "GBP";
  costBps: number;
  cutoffUtc: string;
  status: "suggested" | "confirmed";
}

export const INITIAL_FUNDING: FundingOption[] = [
  {
    id: "FND-301",
    facility: "Intraday Repo Drawdown",
    sourceAccount: "CUST-USD-0411 (Citibank)",
    targetAccount: "NOSTRO-USD-0014 (JPMorgan NY)",
    amount: 5_000_000,
    currency: "USD",
    costBps: 12,
    cutoffUtc: "15:00 UTC",
    status: "suggested",
  },
  {
    id: "FND-302",
    facility: "Inter-Account Nostro Sweep",
    sourceAccount: "NOSTRO-EUR-0089 (Deutsche Bank)",
    targetAccount: "TARGET2 Sweep Pool",
    amount: 1_200_000,
    currency: "EUR",
    costBps: 0,
    cutoffUtc: "16:00 UTC",
    status: "suggested",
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
