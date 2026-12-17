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
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Case ID</th>
                <th className="px-4 py-3 font-medium">Routed Team</th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Summary</th>
                <th className="px-4 py-3 text-right font-medium">Exposure</th>
                <th className="px-4 py-3 text-right font-medium">SLA Timer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exceptions.map((exc) => (
                <tr key={exc.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">
                    {exc.id}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#4F46E5]">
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
