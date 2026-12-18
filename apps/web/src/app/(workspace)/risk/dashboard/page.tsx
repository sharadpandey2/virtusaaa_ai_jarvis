"use client";

import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function RiskDashboardPage() {
  const { usingSampleData, gatewayOnline, exceptions, totals } = useTreasuryData();
  const highRisk = exceptions.filter(
    (e) => e.severity === "critical" || e.severity === "high",
  );

  return (
    <AppShell
      title="Finance & Risk Dashboard"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Critical Exceptions</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-rose-600">
              {totals.criticalExceptions}
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">Shortfall Recall Target</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-sky-600">
              &gt;90%
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
            <p className="text-xs font-medium text-slate-500">False-Positive Target</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-emerald-700">
              &lt;10%
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldAlert className="h-4 w-4 text-rose-600" />
              High-Severity Anomaly &amp; Exposure Triage
            </h2>
            <div className="flex gap-3">
              <Link
                href={"/risk/exposure" as Route}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
              >
                Root Cause
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href={"/risk/audit" as Route}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
              >
                BCBS 248 Audit
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="space-y-2.5">
            {highRisk.map((exc) => (
              <div
                key={exc.id}
                className="flex items-center justify-between rounded-lg border border-sky-100 bg-sky-50/70/70 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-medium text-slate-900">{exc.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {exc.probableCause}
                  </p>
                </div>
                <span className="font-mono font-semibold tabular-nums text-rose-700">
                  {formatCurrencyCompact(exc.amount, exc.currency)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
