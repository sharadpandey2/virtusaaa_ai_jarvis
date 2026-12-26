"use client";

import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildRiskSeed } from "@/lib/workspace-model";

const INITIAL_STATE = buildRiskSeed();

export default function ReportsAuditPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state } = useWorkspaceState("risk", INITIAL_STATE);
  const logs = state.auditEvents;

  return (
    <AppShell
      title="Reports & Audit"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="text-sm font-semibold text-slate-900">
            BCBS 248 Intraday Liquidity Reporting
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Daily maximum intraday liquidity usage, available unencumbered buffers, and
            time-specific payment rail obligations.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="border-b border-sky-100 px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Read-Only Immutable Audit Trail (SHA-256)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Event ID</th>
                  <th className="px-4 py-3 font-medium">Service / Actor</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Resource</th>
                  <th className="px-4 py-3 font-medium">Chain Hash</th>
                  <th className="px-4 py-3 text-right font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {log.id}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {log.actor}
                    </td>
                    <td className="px-4 py-3 text-slate-900">{log.action}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{log.resource}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">
                      {log.immutableLogHash}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                      {log.timeUtc}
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
