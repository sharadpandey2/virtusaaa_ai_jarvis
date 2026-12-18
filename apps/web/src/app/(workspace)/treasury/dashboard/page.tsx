"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ArrowRight } from "lucide-react";
import { IntradayPositionChart } from "@/components/charts/intraday-position-chart";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function TreasuryDashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const {
    usingSampleData,
    gatewayOnline,
    positions,
    intradaySeries,
    totals,
  } = useTreasuryData();

  return (
    <AppShell
      title="Treasury Dashboard"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Total Cash Position</p>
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
            <p className="text-xs font-medium text-slate-500">Projected Shortfall</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-rose-600">
              {formatCurrencyCompact(totals.projectedShortfallUsd, "USD")}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Intraday Liquidity Curve
            </h2>
            <Link
              href={"/treasury/liquidity" as Route}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
            >
              Open Forecast
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <IntradayPositionChart data={intradaySeries} />
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Nostro &amp; Custody Accounts
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 text-slate-500">
                <tr>
                  <th className="py-2 font-medium">Bank / Account</th>
                  <th className="py-2 font-medium">Currency</th>
                  <th className="py-2 text-right font-medium">Actual</th>
                  <th className="py-2 text-right font-medium">Buffer</th>
                  <th className="py-2 text-right font-medium">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {positions.map((pos) => (
                  <tr key={pos.id} className="hover:bg-sky-50/60">
                    <td className="py-2.5">
                      <p className="font-medium text-slate-900">{pos.bank}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {pos.accountNumber}
                      </p>
                    </td>
                    <td className="py-2.5 font-mono text-slate-700">{pos.currency}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrencyCompact(pos.actualBalance, pos.currency)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {formatCurrencyCompact(pos.liquidityBuffer, pos.currency)}
                    </td>
                    <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-emerald-700">
                      {formatCurrencyCompact(pos.availableLiquidity, pos.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
