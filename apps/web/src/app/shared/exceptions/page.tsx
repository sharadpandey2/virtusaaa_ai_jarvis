"use client";

import { useMemo, useState } from "react";
import { Layers, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { ExceptionDetailPanel } from "@/components/tables/exception-detail-panel";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildSharedSeed, type ExceptionAction } from "@/lib/workspace-model";
import type { ExceptionSeverity, TreasuryException } from "@/types/treasury";

const INITIAL_STATE = buildSharedSeed();

const SEVERITY_PILL: Record<ExceptionSeverity, string> = {
  critical: "border-rose-200 bg-rose-50 text-rose-700",
  high: "border-amber-200 bg-amber-50 text-amber-800",
  medium: "border-sky-100 bg-sky-50 text-slate-700",
  low: "border-sky-100 bg-sky-50/70 text-slate-600",
};

export default function ExceptionsPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("shared", INITIAL_STATE);
  const exceptions = state.exceptions;

  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [groupByIncident, setGroupByIncident] = useState<boolean>(false);
  const [selected, setSelected] = useState<TreasuryException | null>(null);

  const filtered = useMemo(() => {
    return exceptions.filter((item) => {
      if (severityFilter !== "all" && item.severity !== severityFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.counterparty.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q)
      );
    });
  }, [exceptions, severityFilter, searchQuery]);

  const handleResolve = async (
    id: string,
    action: ExceptionAction,
    note?: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const result = await apply("exceptions.decide", { id, action, note });
    return result.ok ? { ok: true } : { ok: false, error: result.error };
  };

  return (
    <AppShell
      title="Exceptions"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-4 shadow-lg shadow-sky-100/50">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "critical", "high", "medium", "low"] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  severityFilter === sev
                    ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                    : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setGroupByIncident((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              groupByIncident
                ? "border-sky-300 bg-sky-50 text-sky-700"
                : "border-white/80 bg-white/75 backdrop-blur-sm text-slate-700 hover:bg-sky-50/60"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {groupByIncident ? "Grouped by Incident" : "Group Related Breaks"}
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm shadow-lg shadow-sky-100/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">ID / Incident</th>
                  <th className="px-4 py-3 font-medium">Severity</th>
                  <th className="px-4 py-3 font-medium">Exception</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Counterparty</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Cut-off</th>
                  <th className="px-4 py-3 font-medium">Owner</th>
                  <th className="px-4 py-3 text-right font-medium">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {filtered.map((exc) => (
                  <tr
                    key={exc.id}
                    onClick={() => setSelected(exc)}
                    className="cursor-pointer transition-colors duration-150 hover:bg-sky-50/60"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {exc.id}
                      {groupByIncident && (
                        <span className="ml-1.5 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] text-slate-600">
                          {exc.incidentGroupId}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${SEVERITY_PILL[exc.severity]}`}
                      >
                        <ShieldAlert className="h-3 w-3" />
                        {exc.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{exc.title}</td>
                    <td className="px-4 py-3 text-slate-600">{exc.type}</td>
                    <td className="px-4 py-3 text-slate-600">{exc.counterparty}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrencyCompact(exc.amount, exc.currency)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                      {exc.cutoffTimeUtc}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{exc.owner}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                      {exc.slaRemainingMinutes}m
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ExceptionDetailPanel
        exception={selected}
        onClose={() => setSelected(null)}
        onResolve={handleResolve}
      />
    </AppShell>
  );
}
