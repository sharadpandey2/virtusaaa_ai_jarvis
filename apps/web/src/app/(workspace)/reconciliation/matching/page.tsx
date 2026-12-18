"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

const RECON_ITEMS = [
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
] as const;

const STATUS_STYLE: Record<string, string> = {
  matched: "border-emerald-200 bg-emerald-50 text-emerald-700",
  unmatched: "border-rose-200 bg-rose-50 text-rose-700",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
};

export default function ReconciliationPage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();

  const filtered = RECON_ITEMS.filter(
    (item) => statusFilter === "all" || item.status === statusFilter,
  );

  return (
    <AppShell
      title="Reconciliation"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
          <div className="flex flex-wrap gap-2">
            {(["all", "matched", "unmatched", "pending"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                  statusFilter === s
                    ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                    : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">
            Target auto-match rate: &gt;85%
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm shadow-lg shadow-sky-100/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Ref</th>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 text-right font-medium">Expected</th>
                  <th className="px-4 py-3 text-right font-medium">Actual</th>
                  <th className="px-4 py-3 text-right font-medium">Difference</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {filtered.map((item) => {
                  const diff = item.actual - item.expected;
                  return (
                    <tr key={item.id} className="hover:bg-sky-50/60">
                      <td className="px-4 py-3 font-mono font-medium text-slate-900">
                        {item.id}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">{item.account}</td>
                      <td className="px-4 py-3 text-slate-600">{item.source}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                        {formatCurrencyCompact(item.expected, item.currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrencyCompact(item.actual, item.currency)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                          diff < 0 ? "text-rose-600" : "text-emerald-700"
                        }`}
                      >
                        {formatCurrencyCompact(diff, item.currency)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[item.status]}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                        {item.timestampUtc}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
