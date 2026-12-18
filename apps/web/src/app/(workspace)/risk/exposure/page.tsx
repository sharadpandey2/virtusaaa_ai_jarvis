"use client";

import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";

const CHAIN_STEPS = [
  {
    stage: "Upstream Event",
    title: "DvP Securities Delivery #CS-88412 Failed",
    detail: "Clearstream collateral allocation failed at 13:45 UTC",
    tone: "border-amber-200 bg-amber-50 text-amber-900",
  },
  {
    stage: "Settlement Impact",
    title: "Expected Cash Receipt Delayed",
    detail: "USD 5.00M incoming leg missed 14:00 UTC window",
    tone: "border-sky-100 bg-sky-50/70 text-slate-900",
  },
  {
    stage: "Cash Break",
    title: "NOSTRO-USD-0014 Shortfall (USD 5.00M)",
    detail: "JPMorgan Chase NY actual USD 37.50M vs. expected USD 42.50M",
    tone: "border-rose-200 bg-rose-50 text-rose-900",
  },
];

export default function RootCausePage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();

  return (
    <AppShell
      title="Root Cause Analysis"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-6 shadow-lg shadow-sky-100/50">
          <h2 className="text-sm font-semibold text-slate-900">
            Cross-Domain Correlation Chain — Incident INC-901
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Causal lineage from upstream depository event to intraday Nostro shortfall
          </p>

          <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center">
            {CHAIN_STEPS.map((step, idx) => (
              <div key={step.stage} className="flex flex-1 items-center gap-3">
                <div className={`w-full rounded-xl border p-4 ${step.tone}`}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                    {step.stage}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{step.title}</p>
                  <p className="mt-1 text-xs opacity-85">{step.detail}</p>
                </div>
                {idx < CHAIN_STEPS.length - 1 && (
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
