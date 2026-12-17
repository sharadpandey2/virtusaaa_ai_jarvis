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
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Critical Exceptions</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-rose-600">
              {totals.criticalExceptions}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">Shortfall Recall Target</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-[#4F46E5]">
              &gt;90%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">False-Positive Target</p>
            <p className="mt-2 text-right font-mono text-2xl font-semibold tabular-nums text-emerald-700">
              &lt;10%
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldAlert className="h-4 w-4 text-rose-600" />
              High-Severity Anomaly &amp; Exposure Triage
            </h2>
            <div className="flex gap-3">
              <Link
                href={"/risk/exposure" as Route}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
              >
                Root Cause
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href={"/risk/audit" as Route}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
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
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs"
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
