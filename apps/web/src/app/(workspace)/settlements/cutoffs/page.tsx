"use client";

import { AppShell } from "@/components/layout/app-shell";
import { buildWorkflowQueue } from "@/features/workflows/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildSharedSeed } from "@/lib/workspace-model";

const STAGE_STYLE: Record<string, string> = {
  triage: "border-sky-100 bg-sky-50 text-slate-700",
  investigation: "border-amber-200 bg-amber-50 text-amber-800",
  approval: "border-rose-200 bg-rose-50 text-rose-700",
  closed: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const INITIAL_SHARED = buildSharedSeed();

export default function WorkflowManagementPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state } = useWorkspaceState("shared", INITIAL_SHARED);
  const queue = buildWorkflowQueue(state.exceptions);

  return (
    <AppShell
      title="Cut-off Workflow Queue"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Case ID</th>
                  <th className="px-4 py-3 font-medium">Routed Team</th>
                  <th className="px-4 py-3 font-medium">Owner</th>
                  <th className="px-4 py-3 font-medium">Summary</th>
                  <th className="px-4 py-3 text-right font-medium">Exposure</th>
                  <th className="px-4 py-3 text-right font-medium">Stage</th>
                  <th className="px-4 py-3 text-right font-medium">SLA Timer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {queue.map((item) => (
                  <tr key={item.caseId} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {item.caseId}
                    </td>
                    <td className="px-4 py-3 font-medium text-sky-600">
                      {item.routedTeam}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.owner}</td>
                    <td className="px-4 py-3 text-slate-900">{item.summary}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrencyCompact(item.exposure, item.currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STAGE_STYLE[item.stage]}`}
                      >
                        {item.stage}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                      {item.slaRemainingMinutes}m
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
