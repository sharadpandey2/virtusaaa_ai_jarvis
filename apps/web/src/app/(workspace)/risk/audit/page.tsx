"use client";

import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";

const AUDIT_LOGS = [
  {
    id: "AUD-9904",
    actor: "audit-compliance-service",
    action: "BCBS_248_SNAPSHOT_RECORDED",
    resource: "NOSTRO-USD-0014",
    hash: "8f4e2a19c7b0...44d1",
    timestampUtc: "14:22:08 UTC",
  },
  {
    id: "AUD-9903",
    actor: "alert-case-service",
    action: "EXCEPTION_ROUTED_TO_TREASURY",
    resource: "EXC-2041",
    hash: "3c91b704e112...9a82",
    timestampUtc: "14:20:11 UTC",
  },
  {
    id: "AUD-9902",
    actor: "ingestion-service",
    action: "SWIFT_MT942_NORMALIZED",
    resource: "NOSTRO-USD-0014",
    hash: "1a7d55e8b204...7c09",
    timestampUtc: "14:18:45 UTC",
  },
];

export default function ReportsAuditPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();

  return (
    <AppShell
      title="Reports & Audit"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
          <h2 className="text-sm font-semibold text-slate-900">
            BCBS 248 Intraday Liquidity Reporting
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Daily maximum intraday liquidity usage, available unencumbered buffers, and
            time-specific payment rail obligations.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm shadow-lg shadow-sky-100/50">
          <div className="border-b border-sky-100 px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Read-Only Immutable Audit Trail (SHA-256)
            </h3>
          </div>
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
              {AUDIT_LOGS.map((log) => (
                <tr key={log.id} className="hover:bg-sky-50/60">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">
                    {log.id}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700">{log.actor}</td>
                  <td className="px-4 py-3 text-slate-900">{log.action}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{log.resource}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{log.hash}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                    {log.timestampUtc}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
