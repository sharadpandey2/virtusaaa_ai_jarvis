"use client";

import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function WorkflowManagementPage() {
  const { usingSampleData, gatewayOnline, exceptions, totals } = useTreasuryData();

  return (
    <AppShell
      title="Workflow Management"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm shadow-lg shadow-sky-100/50">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Case ID</th>
                <th className="px-4 py-3 font-medium">Routed Team</th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Summary</th>
                <th className="px-4 py-3 text-right font-medium">Exposure</th>
                <th className="px-4 py-3 text-right font-medium">SLA Timer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100/70">
              {exceptions.map((exc) => (
                <tr key={exc.id} className="hover:bg-sky-50/60">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">
                    {exc.id}
                  </td>
                  <td className="px-4 py-3 font-medium text-sky-600">
                    {exc.department}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{exc.owner}</td>
                  <td className="px-4 py-3 text-slate-900">{exc.title}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                    {formatCurrencyCompact(exc.amount, exc.currency)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                    {exc.slaRemainingMinutes}m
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
