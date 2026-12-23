"use client";

import { useState } from "react";
import { Gauge, Send, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  type DispositionItem,
  type DispositionKind,
  type RoutedTeam,
} from "@/features/settlements/operations-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildSettlementsSeed } from "@/lib/workspace-model";

const STATUS_STYLE: Record<DispositionItem["status"], string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  true_break: "border-rose-200 bg-rose-50 text-rose-700",
  benign_delay: "border-emerald-200 bg-emerald-50 text-emerald-700",
  escalated: "border-pink-200 bg-pink-50 text-pink-700",
};

const TEAMS: RoutedTeam[] = ["Treasury", "Cash Reconciliation"];
const INITIAL_STATE = buildSettlementsSeed();

export default function ExceptionDispositionPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply, setState } = useWorkspaceState("settlements", INITIAL_STATE);
  const items = state.dispositions;
  const [teamDraft, setTeamDraft] = useState<Record<string, RoutedTeam>>({});
  const teamFor = (item: DispositionItem) => teamDraft[item.id] ?? item.assignedTeam;

  const pendingCount = items.filter((i) => i.status === "pending").length;
  const trueBreakCount = items.filter((i) => i.status === "true_break").length;
  const benignCount = items.filter((i) => i.status === "benign_delay").length;

  const decide = async (item: DispositionItem, kind: DispositionKind) => {
    const team = teamFor(item);
    const status: DispositionItem["status"] =
      kind === "True Break" ? "true_break" : "benign_delay";
    setState((prev) => ({
      ...prev,
      dispositions: prev.dispositions.map((entry) =>
        entry.id === item.id ? { ...entry, status, assignedTeam: team } : entry,
      ),
    }));
    const result = await apply("dispositions.decide", { id: item.id, kind, team });
    if (result.ok) {
      toast.success(`${item.id} marked as ${kind}`, {
        description: `Routed to ${team}. The decision is logged in the Risk audit trail.`,
      });
    } else {
      toast.error(result.error);
    }
  };

  const escalate = async (item: DispositionItem) => {
    const team = teamFor(item);
    setState((prev) => ({
      ...prev,
      dispositions: prev.dispositions.map((entry) =>
        entry.id === item.id
          ? { ...entry, status: "escalated", assignedTeam: team }
          : entry,
      ),
    }));
    const result = await apply("dispositions.escalate", { id: item.id, team });
    if (result.ok) {
      toast.success(`${item.id} escalated`, {
        description: `Sent to Risk Controller escalations as ESC-${item.id}.`,
      });
    } else {
      toast.error(result.error);
    }
  };

  const reroute = async (item: DispositionItem, team: RoutedTeam) => {
    setTeamDraft((prev) => ({ ...prev, [item.id]: team }));
    setState((prev) => ({
      ...prev,
      dispositions: prev.dispositions.map((entry) =>
        entry.id === item.id ? { ...entry, assignedTeam: team } : entry,
      ),
    }));
    const result = await apply("dispositions.reroute", { id: item.id, team });
    if (!result.ok) toast.error(result.error);
  };

  return (
    <AppShell
      title="Exception Disposition & Routing"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Awaiting Disposition" value={pendingCount} tone="text-amber-700" />
          <StatCard label="Confirmed True Breaks" value={trueBreakCount} tone="text-rose-700" />
          <StatCard label="Benign Delays" value={benignCount} tone="text-emerald-700" />
        </section>

        <div className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-sky-600" />
            ML-Flagged Anomalies
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Review each alert, confirm if it is a true break or a benign delay, and route the
            ticket to Treasury or Cash Reconciliation.
          </p>
        </div>

        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs shadow-lg shadow-sky-100/50 backdrop-blur-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-600">
                      {item.id}
                    </span>
                    <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {item.anomalyType}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[item.status]}`}
                    >
                      {item.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {item.counterparty}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">{item.reference}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                    {formatCurrencyCompact(item.amount, item.currency)}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                    <Gauge className="h-3 w-3" />
                    Model score {(item.modelScore * 100).toFixed(0)}%
                  </p>
                </div>
              </div>

              <p className="mt-3 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 leading-relaxed text-slate-700">
                {item.modelReason}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-sky-100/80 pt-4">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor={`team-${item.id}`}
                    className="text-[11px] font-medium text-slate-500"
                  >
                    Route to
                  </label>
                  <select
                    id={`team-${item.id}`}
                    value={teamFor(item)}
                    onChange={(e) => {
                      void reroute(item, e.target.value as RoutedTeam);
                    }}
                    className="rounded-lg border border-sky-100 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-sky-300 focus:outline-none"
                  >
                    {TEAMS.map((team) => (
                      <option key={team} value={team}>
                        {team}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-[11px] text-slate-500">
                  Suggested: {item.suggestedDisposition} → {item.suggestedTeam}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void decide(item, "True Break");
                  }}
                  className="rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                >
                  Confirm True Break
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void decide(item, "Benign Delay");
                  }}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  Mark Benign Delay
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void escalate(item);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                >
                  <Send className="h-3 w-3" />
                  Escalate
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
