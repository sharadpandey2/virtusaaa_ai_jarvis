"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, ArrowUpRight, CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { IntradayPositionChart } from "@/components/charts/intraday-position-chart";
import { AppShell } from "@/components/layout/app-shell";
import { CrossRoleFeed } from "@/components/shared/cross-role-feed";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { emitRoleEvent } from "@/lib/cross-role-bus";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function TreasuryDashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sweptIds, setSweptIds] = useState<Record<string, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [fundingRequested, setFundingRequested] = useState(false);
  const [forecastRunning, setForecastRunning] = useState(false);
  const {
    usingSampleData,
    gatewayOnline,
    positions,
    intradaySeries,
    totals,
  } = useTreasuryData();

  const runForecast = () => {
    setForecastRunning(true);
    setTimeout(() => {
      setForecastRunning(false);
      toast.success("Intraday forecast refreshed", {
        description: "Updated shortfall projection synced across desks.",
      });
      emitRoleEvent({
        from: "liquidity-manager",
        to: "risk-controller",
        type: "sync",
        title: "Updated BCBS 248 Forecast",
        detail: "Shortfall curve recalculated",
        amount: totals.projectedShortfallUsd,
        currency: "USD",
      });
    }, 350);
  };

  const requestFunding = () => {
    setFundingRequested(true);
    emitRoleEvent({
      from: "liquidity-manager",
      to: "settlements-specialist",
      type: "funding",
      title: "Repo Drawdown Requested",
      detail: "Approve release before next cut-off",
      amount: Math.max(totals.projectedShortfallUsd, 5_000_000),
      currency: "USD",
    });
    toast.success("Funding request sent to Settlements", {
      description: "Visible immediately in Treasury Ops & Live Handoffs.",
    });
  };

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
        <CrossRoleFeed role="liquidity-manager" />

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={forecastRunning}
            onClick={runForecast}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs font-medium text-sky-700 shadow-sm hover:bg-sky-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${forecastRunning ? "animate-spin" : ""}`} />
            {forecastRunning ? "Refreshing…" : "Run Forecast"}
          </button>
          <button
            type="button"
            onClick={requestFunding}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium shadow-sm transition ${
              fundingRequested
                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                : "bg-sky-600 text-white hover:bg-sky-500"
            }`}
          >
            {fundingRequested ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5" />
            )}
            {fundingRequested ? "Funding Sent to Settlements" : "Request Repo Funding"}
          </button>
        </div>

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
                  <th className="py-2 text-right font-medium">Actions</th>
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
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSweptIds((prev) => ({ ...prev, [pos.id]: true }));
                            emitRoleEvent({
                              from: "liquidity-manager",
                              to: "settlements-specialist",
                              type: "sweep",
                              title: `Sweep Initiated: ${pos.bank}`,
                              detail: pos.accountNumber,
                              amount: Math.round(pos.availableLiquidity * 0.1),
                              currency: pos.currency,
                            });
                            toast.success(`Sweep sent to Settlements for ${pos.bank}`);
                          }}
                          className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                            sweptIds[pos.id]
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
                          }`}
                        >
                          {sweptIds[pos.id] ? "Swept" : "Sweep"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFlaggedIds((prev) => ({ ...prev, [pos.id]: true }));
                            emitRoleEvent({
                              from: "liquidity-manager",
                              to: "risk-controller",
                              type: "escalation",
                              title: `Buffer Watch: ${pos.bank}`,
                              detail: `Flagged from Treasury Desk (${pos.currency})`,
                              amount: pos.liquidityBuffer,
                              currency: pos.currency,
                            });
                            toast.success(`Flagged ${pos.bank} to Risk Controller`);
                          }}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                            flaggedIds[pos.id]
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                          }`}
                        >
                          <ShieldAlert className="h-3 w-3" />
                          {flaggedIds[pos.id] ? "Flagged" : "Flag"}
                        </button>
                      </div>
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
