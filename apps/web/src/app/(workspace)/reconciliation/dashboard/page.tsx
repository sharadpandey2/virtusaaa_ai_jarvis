"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, CheckCircle2, GitCompareArrows, RefreshCw, SearchCode } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LiveAlertCases } from "@/components/risk/live-alert-cases";
import { CrossRoleFeed } from "@/components/shared/cross-role-feed";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { emitRoleEvent } from "@/lib/cross-role-bus";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import Loader from "@/components/loader";

export default function ReconciliationDashboardPage() {
  const [syncedFeeds, setSyncedFeeds] = useState<Record<string, boolean>>({});
  const [resolvedBreaks, setResolvedBreaks] = useState<Record<string, boolean>>({});
  const [escalatedBreaks, setEscalatedBreaks] = useState<Record<string, boolean>>({});
  const { loading, usingSampleData, gatewayOnline, feeds, exceptions, totals } =
    useTreasuryData();
  const reconBreaks = exceptions.filter(
    (e) => e.type === "Unmatched Break" || e.type === "Shortfall",
  );

  return (
    <AppShell
      title="Reconciliation Dashboard"
      usingSampleData={loading ? false : usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={loading ? 0 : totals.openExceptions}
    >
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader />
            <span>Loading reconciliation data from the database…</span>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl space-y-6">
          <CrossRoleFeed role="recon-analyst" />
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
              <p className="text-xs font-medium text-slate-500">Auto-Match Rate</p>
              <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-sky-600">
                {totals.avgAutoMatchRate.toFixed(1)}%
              </p>
              <p className="mt-1 text-right text-[11px] text-slate-400">Target: &gt;85.0%</p>
            </div>
            <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
              <p className="text-xs font-medium text-slate-500">Open Cash Breaks</p>
              <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-amber-700">
                {reconBreaks.length}
              </p>
              <p className="mt-1 text-right text-[11px] text-slate-400">
                SWIFT MT &amp; ISO 20022
              </p>
            </div>
            <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
              <p className="text-xs font-medium text-slate-500">Active Ingestion Feeds</p>
              <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {feeds.length}
              </p>
              <p className="mt-1 text-right text-[11px] text-slate-400">Target latency &lt;30s</p>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Statement &amp; Ledger Feed Health
                </h2>
                <Link
                  href={"/reconciliation/matching" as Route}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
                >
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  Matching Queue
                </Link>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-sky-100 text-slate-500">
                  <tr>
                    <th className="py-2 font-medium">Feed</th>
                    <th className="py-2 text-right font-medium">Latency</th>
                    <th className="py-2 text-right font-medium">Auto-Match</th>
                    <th className="py-2 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100/70">
                  {feeds.map((f) => (
                    <tr key={f.id}>
                      <td className="py-2.5">
                        <p className="font-medium text-slate-900">{f.source}</p>
                        <p className="text-[11px] text-slate-400">{f.standard}</p>
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                        {f.latencySeconds.toFixed(1)}s
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {f.autoMatchRate.toFixed(1)}%
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSyncedFeeds((prev) => ({ ...prev, [f.id]: true }));
                            emitRoleEvent({
                              from: "recon-analyst",
                              to: "liquidity-manager",
                              type: "sync",
                              title: `Feed Re-synced: ${f.source}`,
                              detail: `${f.standard} (${f.autoMatchRate.toFixed(1)}% match)`,
                            });
                            toast.success(`Re-synced ${f.source}`);
                          }}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                            syncedFeeds[f.id]
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
                          }`}
                        >
                          {syncedFeeds[f.id] ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <RefreshCw className="h-3 w-3" />
                          )}
                          {syncedFeeds[f.id] ? "Synced" : "Re-sync"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Breaks Requiring Investigation
                </h2>
                <Link
                  href={"/reconciliation/investigations" as Route}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
                >
                  <SearchCode className="h-3.5 w-3.5" />
                  Investigate
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="space-y-2.5">
                {reconBreaks.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-lg border border-sky-100 bg-sky-50/70/70 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{b.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {b.counterparty} • Owner: {b.owner}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {formatCurrencyCompact(b.amount, b.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setResolvedBreaks((prev) => ({ ...prev, [b.id]: true }));
                          emitRoleEvent({
                            from: "recon-analyst",
                            to: "liquidity-manager",
                            type: "break",
                            title: `Break Resolved: ${b.title}`,
                            detail: `${b.counterparty} cleared`,
                            amount: b.amount,
                            currency: b.currency,
                          });
                          toast.success(`Resolved break: ${b.title}`);
                        }}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                          resolvedBreaks[b.id]
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                        }`}
                      >
                        {resolvedBreaks[b.id] ? "Resolved" : "Resolve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEscalatedBreaks((prev) => ({ ...prev, [b.id]: true }));
                          emitRoleEvent({
                            from: "recon-analyst",
                            to: "risk-controller",
                            type: "escalation",
                            title: `Escalated Break: ${b.title}`,
                            detail: `From Recon (${b.counterparty})`,
                            amount: b.amount,
                            currency: b.currency,
                          });
                          toast.success(`Escalated ${b.title} to Risk Controller`);
                        }}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                          escalatedBreaks[b.id]
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                        }`}
                      >
                        {escalatedBreaks[b.id] ? "Escalated" : "Escalate"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
      <div className="mx-auto max-w-7xl">
        <LiveAlertCases
          endpoint="/api/reconciliation/alert-cases"
          description="Anomaly, graph, and reconciliation alerts from the Kafka pipeline, shown for triage."
        />
      </div>
    </AppShell>
  );
}
