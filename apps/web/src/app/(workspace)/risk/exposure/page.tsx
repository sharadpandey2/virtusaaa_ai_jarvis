"use client";

import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildRiskSeed } from "@/lib/workspace-model";

const INITIAL_STATE = buildRiskSeed();

export default function RootCausePage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state } = useWorkspaceState("risk", INITIAL_STATE);
  const steps = state.rootCauseSteps;

  return (
    <AppShell
      title="Root Cause Analysis"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-xl border border-white/80 bg-white/75 p-6 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="text-sm font-semibold text-slate-900">
            Cross-Domain Correlation Chain — Incident INC-901
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Causal lineage from upstream depository event to intraday Nostro shortfall
          </p>

          <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center">
            {steps.map((step, idx) => (
              <div key={step.stage} className="flex flex-1 items-center gap-3">
                <div className={`w-full rounded-xl border p-4 ${step.tone}`}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                    {step.stage}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{step.title}</p>
                  <p className="mt-1 text-xs opacity-85">{step.detail}</p>
                </div>
                {idx < steps.length - 1 && (
                  <ArrowRight className="hidden h-5 w-5 shrink-0 text-slate-400 lg:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
