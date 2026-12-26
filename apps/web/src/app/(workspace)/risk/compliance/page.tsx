"use client";

import { FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type ComplianceControl } from "@/features/risk/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildRiskSeed } from "@/lib/workspace-model";

const STATUS_STYLE: Record<ComplianceControl["status"], string> = {
  compliant: "border-emerald-200 bg-emerald-50 text-emerald-700",
  attention: "border-amber-200 bg-amber-50 text-amber-800",
  breach: "border-rose-200 bg-rose-50 text-rose-700",
};

const INITIAL_STATE = buildRiskSeed();

export default function RiskCompliancePage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("risk", INITIAL_STATE);
  const controls = state.complianceControls;

  const compliantCount = controls.filter((c) => c.status === "compliant").length;
  const openFindings = controls.filter((c) => c.status !== "compliant").length;
  const complianceRate =
    controls.length > 0 ? Math.round((compliantCount / controls.length) * 100) : 100;

  const setStatus = async (
    control: ComplianceControl,
    status: ComplianceControl["status"],
  ) => {
    const result = await apply("compliance.setStatus", { id: control.id, status });
    if (result.ok) {
      toast.success(`${control.id} marked ${status}`, {
        description: "Control status and check time are saved, and the decision is in the audit trail.",
      });
    } else {
      toast.error(result.error);
    }
  };

  return (
    <AppShell
      title="Compliance & BCBS 248"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Compliance Rate"
            value={`${complianceRate}%`}
            tone={complianceRate >= 80 ? "text-emerald-700" : "text-amber-700"}
          />
          <StatCard label="Open Findings" value={openFindings} tone="text-rose-600" />
          <StatCard label="Controls Monitored" value={controls.length} />
        </section>

        <div className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileCheck2 className="h-4 w-4 text-sky-600" />
            Regulatory Control Status
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Daily checks for BCBS 248 intraday liquidity reporting and ISO 20022 statement
            ingestion.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Control ID</th>
                  <th className="px-4 py-3 font-medium">Framework</th>
                  <th className="px-4 py-3 font-medium">Requirement</th>
                  <th className="px-4 py-3 font-medium">Owner</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Last Check</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {controls.map((control) => (
                  <tr key={control.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {control.id}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{control.framework}</td>
                    <td className="px-4 py-3 text-slate-700">{control.requirement}</td>
                    <td className="px-4 py-3 text-slate-600">{control.owner}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[control.status]}`}
                      >
                        {control.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                      {control.lastCheckUtc}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {control.status === "compliant" ? (
                        <button
                          type="button"
                          onClick={() => {
                            void setStatus(control, "attention");
                          }}
                          className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                        >
                          Flag for review
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            void setStatus(control, "compliant");
                          }}
                          className="rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-2.5 py-1 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                        >
                          Mark compliant
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
