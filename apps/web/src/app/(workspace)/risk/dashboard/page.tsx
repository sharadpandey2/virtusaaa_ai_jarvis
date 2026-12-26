"use client";

import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildRiskSeed } from "@/lib/workspace-model";

const INITIAL_STATE = buildRiskSeed();

export default function RiskDashboardPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state } = useWorkspaceState("risk", INITIAL_STATE);
  const breachedPolicies = state.policies.filter((policy) => policy.status === "breached");
  const pendingEscalations = state.escalations.filter((item) => item.status === "pending");
  const openControls = state.complianceControls.filter((item) => item.status !== "compliant");

  return (
    <AppShell
      title="Finance & Risk Dashboard"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Policies in Breach"
            value={breachedPolicies.length}
            tone="text-rose-700"
          />
          <StatCard
            label="Escalations Awaiting Sign-Off"
            value={pendingEscalations.length}
            tone="text-amber-700"
          />
          <StatCard
            label="Open Compliance Findings"
            value={openControls.length}
            tone="text-rose-700"
          />
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldAlert className="h-4 w-4 text-rose-600" />
              High-Severity Risk Triage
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
                href={"/risk/escalations" as Route}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
              >
                Escalations
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="space-y-2.5">
            {pendingEscalations.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-medium text-slate-900">{item.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.category} · {item.policyId}
                  </p>
                </div>
                <span className="font-mono font-semibold tabular-nums text-rose-700">
                  {formatCurrencyCompact(item.amount, item.currency)}
                </span>
              </div>
            ))}
            {pendingEscalations.length === 0 && (
              <p className="text-xs text-slate-500">No escalations await sign-off.</p>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
