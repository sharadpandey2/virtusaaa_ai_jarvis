"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { CheckCircle2, GitCompareArrows, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  PRIORITY_STYLE,
  type BreakPriority,
  type BreakQueueItem,
} from "@/features/reconciliation/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildReconciliationSeed } from "@/lib/workspace-model";

const INITIAL_STATE = buildReconciliationSeed();

const CATEGORY_ORDER: BreakPriority[] = ["P1", "P2", "P3"];

const STATUS_STYLE: Record<BreakQueueItem["status"], string> = {
  open: "border-amber-200 bg-amber-50 text-amber-800",
  suppressed: "border-slate-300 bg-slate-100 text-slate-700",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const STATUS_LABEL: Record<BreakQueueItem["status"], string> = {
  open: "Open",
  suppressed: "False positive — suppressed",
  resolved: "Resolved",
};

export default function ReconciliationInvestigationsPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("reconciliation", INITIAL_STATE);
  const queue = state.breakQueue;
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "suppressed">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(() => {
    return queue
      .filter((item) => {
        if (statusFilter === "open" && item.status !== "open") return false;
        if (statusFilter === "suppressed" && item.status !== "suppressed") return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          item.id.toLowerCase().includes(q) ||
          item.account.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.counterparty.toLowerCase().includes(q) ||
          item.ledgerRef.toLowerCase().includes(q) ||
          item.bankRef.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const pDiff =
          CATEGORY_ORDER.indexOf(a.priority) - CATEGORY_ORDER.indexOf(b.priority);
        if (pDiff !== 0) return pDiff;
        return a.slaMinutes - b.slaMinutes;
      });
  }, [queue, statusFilter, searchQuery]);

  const openCount = queue.filter((i) => i.status === "open").length;
  const p1Count = queue.filter((i) => i.priority === "P1" && i.status === "open").length;
  const suppressedCount = queue.filter((i) => i.status === "suppressed").length;
  const avgAge =
    queue.length > 0
      ? Math.round(queue.reduce((sum, i) => sum + i.ageMinutes, 0) / queue.length)
      : 0;

  const updateStatus = async (id: string, status: BreakQueueItem["status"]) => {
    if (status !== "open" && status !== "suppressed") return;
    const result = await apply("breaks.setStatus", { id, status });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (status === "suppressed") {
      toast.success(`Break ${id} suppressed as a false positive`, {
        description: "Saved to the shared workspace for model evaluation.",
      });
    } else {
      toast.message(`Break ${id} reopened`, {
        description: "Saved to the shared workspace.",
      });
    }
  };

  return (
    <AppShell
      title="Break Queue"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Open Breaks"
            value={openCount}
            tone={openCount > 0 ? "text-amber-700" : "text-emerald-700"}
          />
          <StatCard label="P1 Open" value={p1Count} tone="text-rose-600" />
          <StatCard
            label="False Positives Suppressed"
            value={suppressedCount}
            tone="text-slate-700"
          />
          <StatCard label="Average Age" value={`${avgAge} min`} hint="Across all breaks" />
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "open", "suppressed"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === status
                    ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                    : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
                }`}
              >
                {status === "all" ? "All breaks" : status}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            Sorted by priority (P1 first), then by time to cut-off.
          </p>
        </section>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Break</th>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Ledger / Bank Ref</th>
                  <th className="px-4 py-3 text-right font-medium">Age</th>
                  <th className="px-4 py-3 font-medium">Cut-off</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {filtered.map((item) => (
                  <tr key={item.id} className="align-top hover:bg-sky-50/60">
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_STYLE[item.priority]}`}
                      >
                        {item.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-medium text-slate-900">{item.id}</p>
                      <p className="mt-0.5 font-medium text-slate-800">{item.category}</p>
                      <p className="mt-0.5 max-w-md text-[11px] text-slate-500">{item.summary}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {item.counterparty} • {item.source} • Match score {item.confidence}%
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-slate-800">{item.account}</p>
                      <p className="text-[11px] text-slate-400">{item.bank}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrencyCompact(item.amount, item.currency)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                      <p>L: {item.ledgerRef}</p>
                      <p>B: {item.bankRef}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {item.ageMinutes}m
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono tabular-nums text-slate-700">{item.cutoffUtc}</p>
                      <p className="text-[11px] text-amber-700">SLA {item.slaMinutes}m</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[item.status]}`}
                      >
                        {STATUS_LABEL[item.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {item.status === "open" ? (
                        <div className="inline-flex flex-col items-end gap-1.5">
                          <Link
                            href={"/reconciliation/matching" as Route}
                            className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-2.5 py-1 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                          >
                            <GitCompareArrows className="h-3 w-3" />
                            Match
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              void updateStatus(item.id, "suppressed");
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                          >
                            <ShieldOff className="h-3 w-3" />
                            Suppress false positive
                          </button>
                        </div>
                      ) : item.status === "suppressed" ? (
                        <button
                          type="button"
                          onClick={() => {
                            void updateStatus(item.id, "open");
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-50"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Reopen
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Resolved</span>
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
