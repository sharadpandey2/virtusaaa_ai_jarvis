"use client";

import { useMemo, useState } from "react";
import { Clock, Flag, TimerReset } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type RailType } from "@/features/settlements/operations-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildSettlementsSeed } from "@/lib/workspace-model";

const RAIL_FILTERS: Array<"all" | RailType> = ["all", "RTGS", "SWIFT", "Local"];
const INITIAL_STATE = buildSettlementsSeed();

const STATUS_STYLE: Record<string, string> = {
  queued: "border-sky-100 bg-sky-50 text-slate-700",
  validated: "border-emerald-200 bg-emerald-50 text-emerald-700",
  held: "border-rose-200 bg-rose-50 text-rose-700",
  pending_approval: "border-amber-200 bg-amber-50 text-amber-800",
};

function slaTone(minutes: number): string {
  if (minutes <= 30) return "text-rose-700";
  if (minutes <= 60) return "text-amber-700";
  return "text-slate-700";
}

export default function CutOffQueueMonitoringPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply, setState } = useWorkspaceState("settlements", INITIAL_STATE);
  const [railFilter, setRailFilter] = useState<"all" | RailType>("all");
  const [priorityOnly, setPriorityOnly] = useState(false);
  const queueItems = state.queue;
  const flagged = useMemo(() => new Set(state.flaggedQueueIds), [state.flaggedQueueIds]);

  const sorted = useMemo(() => {
    return [...queueItems]
      .filter((item) => railFilter === "all" || item.railType === railFilter)
      .filter((item) => !priorityOnly || flagged.has(item.id))
      .sort((a, b) => a.slaMinutes - b.slaMinutes);
  }, [queueItems, railFilter, priorityOnly, flagged]);

  const tightCount = queueItems.filter((i) => i.slaMinutes <= 30).length;
  const pendingValue = queueItems.reduce((sum, i) => sum + i.amount, 0);
  const railGroups = (["RTGS", "SWIFT", "Local"] as RailType[]).map((railType) => {
    const items = queueItems.filter((i) => i.railType === railType);
    return {
      railType,
      count: items.length,
      amount: items.reduce((sum, i) => sum + i.amount, 0),
      rail: items[0]?.rail ?? "",
      nextCutoff: items.sort((a, b) => a.slaMinutes - b.slaMinutes)[0],
    };
  });

  const toggleFlag = async (id: string) => {
    const nextPriority = !flagged.has(id);
    setState((prev) => ({
      ...prev,
      flaggedQueueIds: nextPriority
        ? [...new Set([...prev.flaggedQueueIds, id])]
        : prev.flaggedQueueIds.filter((entry) => entry !== id),
    }));
    const result = await apply("queue.setPriority", { id, priority: nextPriority });
    if (result.ok) {
      toast.success(nextPriority ? `${id} moved to priority` : `Removed priority from ${id}`);
    } else {
      toast.error(result.error);
    }
  };

  return (
    <AppShell
      title="Cut-off & Queue Monitoring"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Items in Queue" value={queueItems.length} />
          <StatCard
            label="Tight SLA (30 min or less)"
            value={tightCount}
            tone="text-rose-700"
            hint="Prioritized first"
          />
          <StatCard
            label="Pending Queue Value"
            value={formatCurrencyCompact(pendingValue, "USD")}
            hint="Mixed currency, shown in units"
          />
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Clock className="h-4 w-4 text-sky-600" />
            Clearing Rails &amp; Market Cut-off Deadlines
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {railGroups.map((group) => (
              <div
                key={group.railType}
                className="rounded-lg border border-sky-100 bg-sky-50/70 p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">{group.railType}</p>
                  <span className="rounded-md border border-sky-100 bg-white px-2 py-0.5 text-[11px] text-slate-600">
                    {group.count} items
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{group.rail}</p>
                <p className="mt-2 font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrencyCompact(group.amount, "USD")}
                </p>
                {group.nextCutoff && (
                  <p className="mt-1 font-mono text-[11px] text-amber-700">
                    Next cut-off {group.nextCutoff.cutoffUtc} ({group.nextCutoff.slaMinutes}m left)
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex flex-wrap gap-2">
            {RAIL_FILTERS.map((rail) => (
              <button
                key={rail}
                type="button"
                onClick={() => setRailFilter(rail)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  railFilter === rail
                    ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                    : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
                }`}
              >
                {rail === "all" ? "All rails" : rail}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPriorityOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              priorityOnly
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-white/80 bg-white/75 text-slate-700 hover:bg-sky-50/60"
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            {priorityOnly ? "Showing priority items" : "Priority items only"}
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Queue ID</th>
                  <th className="px-4 py-3 font-medium">Rail</th>
                  <th className="px-4 py-3 font-medium">Instruction</th>
                  <th className="px-4 py-3 font-medium">Counterparty</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Cut-off</th>
                  <th className="px-4 py-3 text-right font-medium">SLA Timer</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {sorted.map((item) => (
                  <tr key={item.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">{item.id}</td>
                    <td className="px-4 py-3 text-slate-700">
                      <span className="block">{item.rail}</span>
                      <span className="text-[10px] uppercase tracking-wide text-slate-400">
                        {item.railType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{item.instructionType}</td>
                    <td className="px-4 py-3 text-slate-700">{item.counterparty}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrencyCompact(item.amount, item.currency)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                      {item.cutoffUtc}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${slaTone(item.slaMinutes)}`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <TimerReset className="h-3 w-3" />
                        {item.slaMinutes}m
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[item.status]}`}
                      >
                        {item.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          void toggleFlag(item.id);
                        }}
                        aria-label={`Toggle priority for ${item.id}`}
                        className={`rounded-md border p-1.5 ${
                          flagged.has(item.id)
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-sky-100 bg-white text-slate-500 hover:bg-sky-50"
                        }`}
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {sorted.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      No queue items match this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
