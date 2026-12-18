"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function CashPositionPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const { usingSampleData, gatewayOnline, positions, totals } = useTreasuryData();

  const filtered = positions.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.bank.toLowerCase().includes(q) ||
      p.accountNumber.toLowerCase().includes(q) ||
      p.currency.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      title="Cash Position"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Total Cash (USD Eq.)</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {formatCurrencyCompact(totals.totalCashUsd, "USD")}
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Available Liquidity</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-emerald-700">
              {formatCurrencyCompact(totals.availableLiquidityUsd, "USD")}
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Total Accounts</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {positions.length}
            </p>
          </div>
        </section>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm shadow-lg shadow-sky-100/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Bank &amp; Account</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">CCY</th>
                  <th className="px-4 py-3 text-right font-medium">Expected</th>
                  <th className="px-4 py-3 text-right font-medium">Actual</th>
                  <th className="px-4 py-3 text-right font-medium">Buffer</th>
                  <th className="px-4 py-3 text-right font-medium">Available</th>
                  <th className="px-4 py-3 text-right font-medium">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {filtered.map((pos) => (
                  <tr key={pos.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{pos.bank}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {pos.accountNumber}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{pos.accountType}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">{pos.currency}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {formatCurrencyCompact(pos.expectedBalance, pos.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrencyCompact(pos.actualBalance, pos.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {formatCurrencyCompact(pos.liquidityBuffer, pos.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-emerald-700">
                      {formatCurrencyCompact(pos.availableLiquidity, pos.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                      {pos.lastUpdatedUtc}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
