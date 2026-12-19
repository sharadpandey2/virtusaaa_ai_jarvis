"use client";

import { FileCheck2 } from "lucide-react";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { COMPLIANCE_CONTROLS, type ComplianceControl } from "@/features/risk/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";

const STATUS_STYLE: Record<ComplianceControl["status"], string> = {
  compliant: "border-emerald-200 bg-emerald-50 text-emerald-700",
  attention: "border-amber-200 bg-amber-50 text-amber-800",
  breach: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function RiskCompliancePage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();

  const compliantCount = COMPLIANCE_CONTROLS.filter((c) => c.status === "compliant").length;
  const openFindings = COMPLIANCE_CONTROLS.filter((c) => c.status !== "compliant").length;
  const complianceRate = Math.round((compliantCount / COMPLIANCE_CONTROLS.length) * 100);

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
          <StatCard label="Controls Monitored" value={COMPLIANCE_CONTROLS.length} />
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
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {COMPLIANCE_CONTROLS.map((control) => (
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
