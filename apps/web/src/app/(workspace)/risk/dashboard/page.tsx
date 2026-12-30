"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { LiveAlertCases } from "@/components/risk/live-alert-cases";
import { CrossRoleFeed } from "@/components/shared/cross-role-feed";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { emitRoleEvent } from "@/lib/cross-role-bus";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function RiskDashboardPage() {
  const [decisions, setDecisions] = useState<Record<string, "approved" | "rejected">>({});
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state } = useWorkspaceState("risk");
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
        <CrossRoleFeed role="risk-controller" />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              emitRoleEvent({
                from: "risk-controller",
                to: "all",
                type: "escalation",
                title: "BCBS 248 Audit Checkpoint",
                detail: "All desks requested to verify open exceptions",
              });
              toast.success("Broadcast audit checkpoint to all 3 desks");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-rose-500"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Broadcast Audit Check
          </button>
          <button
            type="button"
            onClick={() => {
              emitRoleEvent({
                from: "risk-controller",
                to: "liquidity-manager",
                type: "sync",
                title: "Policy Limits Verified",
                detail: "Risk Office cleared intraday buffer thresholds",
              });
              toast.success("Sent policy clearance to Liquidity Manager");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Clear Policy Limits
          </button>
        </div>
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
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold tabular-nums text-rose-700">
                    {formatCurrencyCompact(item.amount, item.currency)}
                  </span>
                  {decisions[item.id] ? (
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                        decisions[item.id] === "approved"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      }`}
                    >
                      {decisions[item.id]}
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setDecisions((prev) => ({ ...prev, [item.id]: "approved" }));
                          emitRoleEvent({
                            from: "risk-controller",
                            to: "settlements-specialist",
                            type: "escalation",
                            title: `Escalation Approved: ${item.title}`,
                            detail: item.policyId,
                            amount: item.amount,
                            currency: item.currency,
                          });
                          toast.success(`Approved ${item.title}`);
                        }}
                        className="rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-500"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDecisions((prev) => ({ ...prev, [item.id]: "rejected" }));
                          emitRoleEvent({
                            from: "risk-controller",
                            to: "recon-analyst",
                            type: "break",
                            title: `Escalation Returned: ${item.title}`,
                            detail: "Requires further investigation",
                            amount: item.amount,
                            currency: item.currency,
                          });
                          toast.error(`Returned ${item.title} to Recon`);
                        }}
                        className="rounded-md border border-rose-200 bg-white px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-50"
                      >
                        Return
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {pendingEscalations.length === 0 && (
              <p className="text-xs text-slate-500">No escalations await sign-off.</p>
            )}
          </div>
        </section>

        <LiveAlertCases />
      </div>
    </AppShell>
  );
}
