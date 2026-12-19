"use client";

import { CopilotBrief } from "@/components/ai/copilot-brief";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";

export default function AiIntelligencePage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();

  const models = [
    {
      name: "Isolation Forest Anomaly Detector",
      status: "Active",
      target: "False positives < 10%",
      detail: "Unsupervised velocity, amount, and counterparty risk scoring.",
    },
    {
      name: "GBDT Quantile Liquidity Forecaster",
      status: "Active",
      target: "Shortfall recall > 90%",
      detail: "Intraday p10 / p50 / p90 balance projections across Nostro rails.",
    },
    {
      name: "Guardrailed SOP RAG Co-Pilot",
      status: "Active",
      target: "Auto-match > 85%",
      detail: "pgvector retrieval with deterministic numeric grounding verification.",
    },
  ];

  return (
    <AppShell
      title="AI Intelligence"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <CopilotBrief />

        <div className="grid gap-4 md:grid-cols-3">
          {models.map((m) => (
            <div
              key={m.name}
              className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  {m.status}
                </span>
                <span className="font-mono text-[11px] font-medium text-sky-600">
                  Target: {m.target}
                </span>
              </div>
              <h2 className="mt-3 text-sm font-semibold text-slate-900">{m.name}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{m.detail}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
          <h2 className="text-sm font-semibold text-slate-900">
            Operator Feedback &amp; Model Overrides
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Accept, Modify, and Reject decisions from the Exception Detail panel are logged to
            feedback-retraining-service to calibrate thresholds.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
