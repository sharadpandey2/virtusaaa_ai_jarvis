"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, Clock, LayoutDashboard, ShieldAlert } from "lucide-react";
import { IntradayPositionChart } from "@/components/charts/intraday-position-chart";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import {
  ROLE_STORAGE_KEY,
  getWorkspaceRouteForRole,
  isValidRole,
  type TreasuryRoleId,
} from "@/lib/role-access";
import { formatCurrencyCompact } from "@/lib/treasury-data";

const SEVERITY_PILL: Record<string, string> = {
  critical: "border-rose-200 bg-rose-50 text-rose-700",
  high: "border-amber-200 bg-amber-50 text-amber-800",
  medium: "border-sky-100 bg-sky-50 text-slate-700",
  low: "border-sky-100 bg-sky-50/70 text-slate-600",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  healthy: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export default function OverviewPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [workspaceRoute, setWorkspaceRoute] = useState<Route>("/treasury/dashboard" as Route);

  useEffect(() => {
    const storedRole = window.localStorage.getItem(ROLE_STORAGE_KEY);
    if (isValidRole(storedRole)) {
      setWorkspaceRoute(getWorkspaceRouteForRole(storedRole as TreasuryRoleId));
    }
  }, []);
  const {
    usingSampleData,
    gatewayOnline,
    exceptions,
    intradaySeries,
    cutoffs,
    feeds,
    totals,
  } = useTreasuryData();

  const filteredExceptions = exceptions.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.counterparty.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });

  const kpis = [
    {
      label: "Total Cash Position",
      value: formatCurrencyCompact(totals.totalCashUsd, "USD"),
      sub: "4 Nostro & Custody accounts",
      tone: "text-slate-900",
    },
    {
      label: "Available Liquidity",
      value: formatCurrencyCompact(totals.availableLiquidityUsd, "USD"),
      sub: "Net of intraday buffers",
      tone: "text-slate-900",
    },
    {
      label: "Projected Shortfall",
      value: formatCurrencyCompact(totals.projectedShortfallUsd, "USD"),
      sub: "Target recall: >90%",
      tone: totals.projectedShortfallUsd > 0 ? "text-rose-600" : "text-emerald-700",
    },
    {
      label: "Open / Critical Exceptions",
      value: `${totals.openExceptions} / ${totals.criticalExceptions}`,
      sub: "Grouped by incident",
      tone: totals.criticalExceptions > 0 ? "text-amber-700" : "text-slate-900",
    },
    {
      label: "Auto-Match Rate",
      value: `${totals.avgAutoMatchRate.toFixed(1)}%`,
      sub: "Target: >85.0%",
      tone: "text-sky-600",
    },
  ];

  return (
    <AppShell
      title="Overview"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm px-5 py-3.5 shadow-lg shadow-sky-100/50">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              VIRTUS AI — Cash &amp; Liquidity Control Plane
            </p>
            <p className="text-xs text-slate-500">
              Overview of today&apos;s positions, exceptions, cut-offs, and feed health.
            </p>
          </div>
          <Link
            href={workspaceRoute}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-4 py-2 text-xs font-medium text-white shadow-md shadow-pink-200/60 transition-colors hover:from-sky-400 hover:to-pink-400"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Open My Workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 5 KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50"
            >
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
              <p
                className={`mt-2 text-right font-mono text-2xl font-semibold tracking-tight tabular-nums ${kpi.tone}`}
              >
                {kpi.value}
              </p>
              <p className="mt-1 text-right text-[11px] text-slate-400">{kpi.sub}</p>
            </div>
          ))}
        </section>

        {/* Hero Chart + Top Exceptions */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Intraday Cash Position (Expected vs. Actual)
                </h2>
                <p className="text-xs text-slate-500">
                  Aggregate USD equivalent across Nostro &amp; Custodian rails
                </p>
              </div>
              <Link
                href={"/treasury/liquidity" as Route}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
              >
                Forecast detail
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <IntradayPositionChart data={intradaySeries} />
          </div>

          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Top Exceptions by Urgency
                </h2>
                <p className="text-xs text-slate-500">
                  Prioritized by monetary impact &amp; cut-off SLA
                </p>
              </div>
              <Link
                href={"/shared/exceptions" as Route}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {filteredExceptions.map((exc) => (
                <Link
                  key={exc.id}
                  href={`/shared/exceptions?id=${exc.id}` as Route}
                  className="block rounded-lg border border-sky-100 p-3 transition-colors duration-150 hover:border-sky-200 hover:bg-sky-50/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${SEVERITY_PILL[exc.severity]}`}
                    >
                      <ShieldAlert className="h-3 w-3" />
                      {exc.severity}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {formatCurrencyCompact(exc.amount, exc.currency)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-slate-900">
                    {exc.title}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{exc.counterparty}</span>
                    <span className="font-mono tabular-nums">
                      Cut-off {exc.cutoffTimeUtc} ({exc.slaRemainingMinutes}m)
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Upcoming Cut-offs + Data Feed Health */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Upcoming Market Cut-offs
              </h2>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                UTC Market Rails
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sky-100 text-slate-500">
                    <th className="py-2 font-medium">Payment Rail</th>
                    <th className="py-2 font-medium">Cut-off</th>
                    <th className="py-2 text-right font-medium">Pending</th>
                    <th className="py-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100/70">
                  {cutoffs.map((c) => (
                    <tr key={c.id} className="hover:bg-sky-50/60">
                      <td className="py-2.5 font-medium text-slate-900">{c.rail}</td>
                      <td className="py-2.5 font-mono tabular-nums text-slate-600">
                        {c.cutoffUtc} ({c.minutesRemaining}m)
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrencyCompact(c.pendingAmount, c.currency)}
                      </td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${SEVERITY_PILL[c.status]}`}
                        >
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Data Feed Health
              </h2>
              <span className="text-xs text-slate-500">Target latency &lt;30s</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sky-100 text-slate-500">
                    <th className="py-2 font-medium">Feed</th>
                    <th className="py-2 text-right font-medium">Latency</th>
                    <th className="py-2 text-right font-medium">Auto-Match</th>
                    <th className="py-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100/70">
                  {feeds.map((f) => (
                    <tr key={f.id} className="hover:bg-sky-50/60">
                      <td className="py-2.5">
                        <p className="font-medium text-slate-900">{f.source}</p>
                        <p className="text-[11px] text-slate-400">{f.standard}</p>
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                        {f.latencySeconds.toFixed(1)}s
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {f.autoMatchRate.toFixed(1)}%
                      </td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${SEVERITY_PILL[f.status]}`}
                        >
                          {f.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
