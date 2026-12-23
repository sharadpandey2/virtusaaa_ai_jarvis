"use client";

import { Activity, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildRiskSeed } from "@/lib/workspace-model";

const CLUSTER_STYLE: Record<string, string> = {
  "Counterparty Outage": "border-rose-200 bg-rose-50 text-rose-700",
  "Cut-off Cascade": "border-amber-200 bg-amber-50 text-amber-800",
  "Market-Stress Crunch": "border-pink-200 bg-pink-50 text-pink-700",
};

const INITIAL_STATE = buildRiskSeed();

export default function StressTestingPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("risk", INITIAL_STATE);
  const scenarios = state.scenarios;
  const validated = new Set(state.validatedScenarioIds);

  const validateScenario = async (id: string, pass: boolean) => {
    const result = await apply("scenarios.validate", { id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (pass) {
      toast.success(`${id} buffer target validated`, {
        description: "The reduced buffer still covers projected shortfall and penalty cost.",
      });
    } else {
      toast.error(`${id} buffer reduction rejected`, {
        description: "The reduced buffer would breach the floor. Keep the current buffer.",
      });
    }
  };

  const passing = scenarios.filter((s) => s.bufferReductionPass).length;
  const criticalCount = scenarios.filter((s) => s.severity === "critical").length;

  return (
    <AppShell
      title="Tail-Risk & Scenario Stress Testing"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">
              Buffer-reduction targets are valid only when every critical scenario passes.
            </p>
            <p className="mt-1 leading-relaxed">
              Each cluster models linked events: counterparty outages, cut-off cascades and
              market-stress crunches. The target must cover the projected shortfall and the
              overdraft or penalty cost.
            </p>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Scenario Clusters" value={scenarios.length} />
          <StatCard
            label="Critical Scenarios"
            value={criticalCount}
            tone="text-rose-700"
          />
          <StatCard
            label="Buffer Target Passes"
            value={`${passing} of ${scenarios.length}`}
            tone={passing === scenarios.length ? "text-emerald-700" : "text-amber-700"}
          />
        </section>

        <div className="space-y-4">
          {scenarios.map((scenario) => (
            <div
              key={scenario.id}
              className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs shadow-lg shadow-sky-100/50 backdrop-blur-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-600">
                      {scenario.id}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${CLUSTER_STYLE[scenario.cluster]}`}
                    >
                      {scenario.cluster}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                        scenario.severity === "critical"
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {scenario.severity}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{scenario.name}</p>
                  <p className="mt-1 max-w-2xl leading-relaxed text-slate-600">
                    {scenario.narrative}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium text-slate-500">Probability</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                    {scenario.probabilityPct}%
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Projected shortfall</p>
                  <p className="mt-1 font-mono font-semibold text-rose-700">
                    {scenario.projectedShortfall}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Buffer after event</p>
                  <p
                    className={`mt-1 font-mono font-semibold ${
                      scenario.bufferAfter.includes("-")
                        ? "text-rose-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {scenario.bufferAfter}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Overdraft / penalty cost</p>
                  <p className="mt-1 font-mono font-semibold text-slate-800">
                    {scenario.overdraftCost}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">
                    Buffer reduction tested
                  </p>
                  <p className="mt-1 font-mono font-semibold text-slate-800">
                    -{scenario.bufferReductionTestedPct}%
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Target result</p>
                  <p
                    className={`mt-1 inline-flex items-center gap-1 font-semibold ${
                      scenario.bufferReductionPass ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {scenario.bufferReductionPass ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {scenario.bufferReductionPass ? "Pass" : "Fail"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sky-100/80 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    void validateScenario(scenario.id, scenario.bufferReductionPass);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                >
                  <Activity className="h-3 w-3" />
                  Validate buffer target
                </button>
                {validated.has(scenario.id) && (
                  <span
                    className={`text-[11px] font-medium ${
                      scenario.bufferReductionPass ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {scenario.bufferReductionPass
                      ? "Validated and recorded in the risk log."
                      : "Rejected. Buffer floor holds."}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
