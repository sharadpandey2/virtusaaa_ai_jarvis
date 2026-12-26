"use client";

import { Activity, BrainCircuit, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type ModelEvaluation } from "@/features/risk/governance-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildRiskSeed } from "@/lib/workspace-model";

const GATE_LABEL: Record<ModelEvaluation["gateStatus"], string> = {
  approved: "Approved",
  pending_review: "Pending review",
  blocked: "Blocked",
};

const GATE_STYLE: Record<ModelEvaluation["gateStatus"], string> = {
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  pending_review: "border-amber-200 bg-amber-50 text-amber-800",
  blocked: "border-rose-200 bg-rose-50 text-rose-700",
};

const DRIFT_STYLE: Record<string, string> = {
  stable: "border-emerald-200 bg-emerald-50 text-emerald-700",
  watch: "border-amber-200 bg-amber-50 text-amber-800",
  breach: "border-rose-200 bg-rose-50 text-rose-700",
};

const INITIAL_STATE = buildRiskSeed();

export default function ModelRiskDriftPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("risk", INITIAL_STATE);
  const models = state.models;
  const driftRows = state.featureDrift;
  const overrideRows = state.manualOverrides;

  const approveGate = async (version: string) => {
    const result = await apply("models.setGate", {
      modelVersion: version,
      gateStatus: "approved",
    });
    if (result.ok) {
      toast.success(`${version} passed the retraining gate`, {
        description: "The model stays in shadow mode until the release is scheduled.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const blockGate = async (version: string) => {
    const result = await apply("models.setGate", {
      modelVersion: version,
      gateStatus: "blocked",
    });
    if (result.ok) {
      toast.warning(`${version} blocked at the gate`, {
        description: "Model update cannot go to production. Review drift before resubmission.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const pendingCount = models.filter((m) => m.gateStatus === "pending_review").length;
  const blockedCount = models.filter((m) => m.gateStatus === "blocked").length;

  return (
    <AppShell
      title="Model Risk & Drift Oversight"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Tracked Models" value={models.length} />
          <StatCard
            label="Gates Pending Review"
            value={pendingCount}
            tone="text-amber-700"
          />
          <StatCard
            label="Blocked Models"
            value={blockedCount}
            tone="text-rose-700"
            hint="Drift or override limit crossed"
          />
        </section>

        <div className="space-y-4">
          {models.map((model) => (
            <div
              key={model.modelVersion}
              className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs shadow-lg shadow-sky-100/50 backdrop-blur-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-600">
                      {model.modelVersion}
                    </span>
                    <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                      {model.stage}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${GATE_STYLE[model.gateStatus]}`}
                    >
                      {GATE_LABEL[model.gateStatus]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{model.modelName}</p>
                  <p className="mt-1 text-[11px] text-slate-600">{model.notes}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium text-slate-500">Feature drift score</p>
                  <p
                    className={`font-mono text-lg font-semibold tabular-nums ${
                      model.featureDriftScore > 0.2 ? "text-rose-700" : "text-emerald-700"
                    }`}
                  >
                    {model.featureDriftScore.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {[
                  ["Precision", model.precision.toFixed(2)],
                  ["Recall", model.recall.toFixed(2)],
                  ["PR-AUC", model.prAuc.toFixed(2)],
                  ["False-positive rate", `${(model.falsePositiveRate * 100).toFixed(1)}%`],
                  ["WAPE / MAE", `${model.wapePct}% / ${model.mae}`],
                  ["Interval coverage", `${model.intervalCoveragePct}%`],
                  ["Manual overrides", `${model.overrideRatePct}%`],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2"
                  >
                    <p className="text-[10px] font-medium text-slate-500">{label}</p>
                    <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              {model.gateStatus === "pending_review" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void approveGate(model.modelVersion);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Approve controlled update
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void blockGate(model.modelVersion);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3 w-3" />
                    Block update
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
            <Activity className="h-4 w-4 text-sky-600" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Feature Drift Monitor (threshold 0.20)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Feature</th>
                  <th className="px-4 py-3 text-right font-medium">Drift Score</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {driftRows.map((row) => (
                  <tr key={row.feature} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {row.driftScore.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${DRIFT_STYLE[row.status]}`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
            <BrainCircuit className="h-4 w-4 text-sky-600" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Manual Override Investigation
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Case</th>
                  <th className="px-4 py-3 font-medium">Model Version</th>
                  <th className="px-4 py-3 font-medium">Override Reason Code</th>
                  <th className="px-4 py-3 font-medium">Approver ID</th>
                  <th className="px-4 py-3 font-medium">Log Hash</th>
                  <th className="px-4 py-3 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {overrideRows.map((row) => (
                  <tr key={`${row.caseId}-${row.date}`} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {row.caseId}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{row.modelVersion}</td>
                    <td className="px-4 py-3 text-slate-700">{row.overrideReasonCode}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">{row.approverId}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{row.immutableLogHash}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                      {row.date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
