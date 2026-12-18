"use client";

import { useState } from "react";
import { CheckCircle2, Landmark } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

interface FundingOption {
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

const INITIAL_FUNDING: FundingOption[] = [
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

export default function TreasuryFundingPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const [options, setOptions] = useState<FundingOption[]>(INITIAL_FUNDING);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const executeFunding = (id: string) => {
    setOptions((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: "confirmed" } : o)),
    );
    toast.success(`Funding instruction ${id} confirmed`, {
      description: "Dispatched to Settlements with audit trail entry.",
    });
    setConfirmId(null);
  };

  return (
    <AppShell
      title="Treasury Funding"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Projected Shortfall</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-rose-600">
              {formatCurrencyCompact(totals.projectedShortfallUsd, "USD")}
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Available Liquidity</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-emerald-700">
              {formatCurrencyCompact(totals.availableLiquidityUsd, "USD")}
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Suggested Actions</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {options.filter((o) => o.status === "suggested").length}
            </p>
          </div>
        </section>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm shadow-lg shadow-sky-100/50">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">ID</th>
                <th className="px-4 py-3 font-medium">Facility</th>
                <th className="px-4 py-3 font-medium">Source → Target</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 text-right font-medium">Cost (bps)</th>
                <th className="px-4 py-3 font-medium">Cut-off</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100/70">
              {options.map((opt) => (
                <tr key={opt.id} className="hover:bg-sky-50/60">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">
                    {opt.id}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <span className="inline-flex items-center gap-1.5">
                      <Landmark className="h-3.5 w-3.5 text-sky-600" />
                      {opt.facility}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {opt.sourceAccount} → {opt.targetAccount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrencyCompact(opt.amount, opt.currency)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                    {opt.costBps} bps
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                    {opt.cutoffUtc}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {opt.status === "confirmed" ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Confirmed
                      </span>
                    ) : confirmId === opt.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => executeFunding(opt.id)}
                          className="rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-2.5 py-1 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                        >
                          Confirm Move
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="rounded-md border border-white/80 bg-white/75 backdrop-blur-sm px-2 py-1 text-[11px] text-slate-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(opt.id)}
                        className="rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                      >
                        Execute
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
