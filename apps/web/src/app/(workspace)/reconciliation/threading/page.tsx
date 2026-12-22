"use client";

import { useState } from "react";
import { GitBranch } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import {
  CASE_THREADS,
  THREAD_STATUS_STYLE,
  THREAD_SYSTEM_STYLE,
} from "@/features/reconciliation/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function ReconciliationThreadingPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const [activeCaseId, setActiveCaseId] = useState(CASE_THREADS[0]!.caseId);
  const active = CASE_THREADS.find((c) => c.caseId === activeCaseId) ?? CASE_THREADS[0]!;

  return (
    <AppShell
      title="Root-Cause & Event Threading"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <span className="mr-1 text-xs font-medium text-slate-500">Select case:</span>
          {CASE_THREADS.map((c) => (
            <button
              key={c.caseId}
              type="button"
              onClick={() => setActiveCaseId(c.caseId)}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                activeCaseId === c.caseId
                  ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                  : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
              }`}
            >
              {c.caseId} • {c.breakId}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-400">
            Event threading links ERP, SWIFT, payment, settlement, custodian and ledger records.
            Graph-based correlation comes in a later phase.
          </span>
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{active.title}</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {active.caseId} • {active.breakId} • {active.account} •{" "}
                {formatCurrencyCompact(active.amount, active.currency)}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md border border-sky-100 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700">
              <GitBranch className="h-3 w-3" />
              {active.events.length} linked events
            </span>
          </div>
          <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
            {active.rootCause}
          </p>
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Event Thread</h2>
          <ol className="relative space-y-3 border-l border-sky-200 pl-5">
            {active.events.map((event) => (
              <li key={event.id} className="relative">
                <span
                  className={`absolute -left-[27px] top-3 h-2.5 w-2.5 rounded-full border-2 ${
                    event.status === "failed"
                      ? "border-rose-400 bg-rose-100"
                      : event.status === "warning"
                        ? "border-amber-400 bg-amber-100"
                        : "border-emerald-400 bg-emerald-100"
                  }`}
                />
                <div className="rounded-lg border border-sky-100 bg-white/70 p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {event.timestampUtc}
                    </span>
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${THREAD_SYSTEM_STYLE[event.system]}`}
                    >
                      {event.system}
                    </span>
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${THREAD_STATUS_STYLE[event.status]}`}
                    >
                      {event.status}
                    </span>
                    <span className="ml-auto font-mono text-[11px] text-slate-400">
                      {event.id} • ref {event.ref}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-slate-900">{event.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{event.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </AppShell>
  );
}
