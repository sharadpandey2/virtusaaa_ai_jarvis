"use client";

import { CheckCircle2, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type PolicyRule } from "@/features/risk/governance-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildRiskSeed } from "@/lib/workspace-model";

const STATUS_LABEL: Record<PolicyRule["status"], string> = {
  active: "Active",
  breached: "Breached",
  pending_approval: "Pending approval",
};

const STATUS_STYLE: Record<PolicyRule["status"], string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  breached: "border-rose-200 bg-rose-50 text-rose-700",
  pending_approval: "border-amber-200 bg-amber-50 text-amber-800",
};

const INITIAL_STATE = buildRiskSeed();

export default function LimitPolicyGovernancePage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("risk", INITIAL_STATE);
  const rules = state.policies;
  const tiers = state.counterpartyTiers;

  const approveRule = async (policyId: string) => {
    const result = await apply("policies.approve", { policyId });
    if (result.ok) {
      toast.success(`${policyId} approved`, {
        description:
          "The rule and model feature use the new threshold. The decision is in the audit trail and linked waivers are updated.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const breachers = rules.filter((r) => r.status === "breached").length;
  const pending = rules.filter((r) => r.status === "pending_approval").length;

  return (
    <AppShell
      title="Limit, Threshold & Policy Governance"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex gap-3 rounded-xl border border-sky-100 bg-white/75 p-4 text-xs text-slate-700 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <SlidersHorizontal className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
          <div>
            <p className="font-semibold text-slate-900">
              One policy set feeds the deterministic rules and the XGBoost risk score.
            </p>
            <p className="mt-1 leading-relaxed">
              Each policy stores a policy ID, threshold, breach percent and model feature. A limit
              breach raises the score and routes the case to the Risk Controller.
            </p>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Active Policies" value={rules.length} />
          <StatCard
            label="Policies in Breach"
            value={breachers}
            tone="text-rose-700"
            hint="Breach percent shown on each card"
          />
          <StatCard
            label="Awaiting Risk Approval"
            value={pending}
            tone="text-amber-700"
          />
        </section>

        <div className="space-y-4">
          {rules.map((rule) => (
            <div
              key={rule.policyId}
              className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs shadow-lg shadow-sky-100/50 backdrop-blur-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-600">
                      {rule.policyId}
                    </span>
                    <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {rule.category}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[rule.status]}`}
                    >
                      {STATUS_LABEL[rule.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{rule.name}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{rule.scope}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium text-slate-500">Limit breach</p>
                  <p
                    className={`font-mono text-lg font-semibold tabular-nums ${
                      rule.limitBreachPct > 0 ? "text-rose-700" : "text-emerald-700"
                    }`}
                  >
                    {rule.limitBreachPct > 0 ? `+${rule.limitBreachPct}%` : "Within limit"}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Threshold</p>
                  <p className="mt-1 font-medium text-slate-800">{rule.threshold}</p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Current value</p>
                  <p className="mt-1 font-medium text-slate-800">{rule.current}</p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Deterministic rule</p>
                  <p className="mt-1 font-medium text-slate-800">{rule.ruleTarget}</p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Model feature</p>
                  <p className="mt-1 font-mono text-[11px] font-medium text-slate-800">
                    {rule.modelFeature}
                  </p>
                </div>
              </div>

              {rule.status === "pending_approval" && (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      void approveRule(rule.policyId);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Approve threshold change
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
            <ShieldCheck className="h-4 w-4 text-sky-600" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Counterparty Risk Tiers (POL-TIER-004)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Counterparty</th>
                  <th className="px-4 py-3 font-medium">Tier</th>
                  <th className="px-4 py-3 text-right font-medium">SLA Timer</th>
                  <th className="px-4 py-3 text-right font-medium">Concentration</th>
                  <th className="px-4 py-3 text-right font-medium">Second Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {tiers.map((row) => (
                  <tr key={row.counterparty} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {row.counterparty}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{row.tier}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {row.slaMinutes}m
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                        row.concentrationPct > 18 ? "text-rose-700" : "text-slate-700"
                      }`}
                    >
                      {row.concentrationPct}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          row.secondCheck
                            ? "border-pink-200 bg-pink-50 text-pink-700"
                            : "border-sky-100 bg-sky-50 text-slate-600"
                        }`}
                      >
                        {row.secondCheck ? "Required" : "Single check"}
                      </span>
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
