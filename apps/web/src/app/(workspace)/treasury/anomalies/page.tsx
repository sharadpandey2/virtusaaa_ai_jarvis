"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, Check } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  type AnomalyStatus,
  type AnomalyType,
  type LiquidityAnomaly,
} from "@/features/treasury/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";

const SEVERITY_STYLE: Record<LiquidityAnomaly["severity"], string> = {
  critical: "border-rose-200 bg-rose-50 text-rose-700",
  high: "border-amber-200 bg-amber-50 text-amber-800",
  medium: "border-sky-100 bg-sky-50 text-slate-700",
};

const STATUS_STYLE: Record<AnomalyStatus, string> = {
  open: "border-rose-200 bg-rose-50 text-rose-700",
  acknowledged: "border-amber-200 bg-amber-50 text-amber-800",
  escalated: "border-slate-300 bg-slate-100 text-slate-700",
};

const TYPE_FILTERS: Array<"all" | AnomalyType> = [
  "all",
  "Unexpected Withdrawal",
  "Funding Gap",
  "Unusual Intraday Swing",
];

export default function TreasuryAnomaliesPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply, loading, error } = useWorkspaceState("liquidity");
  const anomalies = state.anomalies;
  const [severityFilter, setSeverityFilter] = useState<"all" | LiquidityAnomaly["severity"]>(
    "all",
  );
  const [typeFilter, setTypeFilter] = useState<"all" | AnomalyType>("all");
  const [expandedId, setExpandedId] = useState<string | null>("ANM-501");

  const filtered = useMemo(
    () =>
      anomalies.filter((a) => {
        if (severityFilter !== "all" && a.severity !== severityFilter) return false;
        if (typeFilter !== "all" && a.type !== typeFilter) return false;
        return true;
      }),
    [anomalies, severityFilter, typeFilter],
  );

  const openCount = anomalies.filter((a) => a.status === "open").length;
  const criticalCount = anomalies.filter((a) => a.severity === "critical").length;
  const highCount = anomalies.filter((a) => a.severity === "high").length;
  const cutoffCandidates = anomalies
    .filter((a) => a.status !== "acknowledged")
    .map((a) => a.minutesToCutoff);
  const earliestCutoff =
    cutoffCandidates.length > 0 ? Math.min(...cutoffCandidates) : 0;

  const setStatus = async (id: string, status: AnomalyStatus) => {
    const result = await apply("anomalies.setStatus", { id, status });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (status === "acknowledged") {
      toast.success(`Anomaly ${id} acknowledged`);
    } else {
      toast.message(`Anomaly ${id} escalated to the Risk Office`);
    }
  };

  return (
    <AppShell
      title="Liquidity Anomaly Alerts"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        {loading && (
          <p className="rounded-xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs text-slate-600">
            Loading anomaly alert data from the database...
          </p>
        )}
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            {error}
          </p>
        )}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Open Alerts"
            value={openCount}
            tone={openCount > 0 ? "text-rose-600" : "text-emerald-700"}
          />
          <StatCard label="Critical Alerts" value={criticalCount} tone="text-rose-600" />
          <StatCard label="High Alerts" value={highCount} tone="text-amber-700" />
          <StatCard
            label="Earliest Cut-off"
            value={`${earliestCutoff} min`}
            hint="Time left on the nearest open alert"
            tone={earliestCutoff <= 45 ? "text-rose-600" : "text-slate-900"}
          />
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "critical", "high", "medium"] as const).map((sev) => (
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
          <div className="flex flex-wrap items-center gap-2">
            {TYPE_FILTERS.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  typeFilter === type
                    ? "border-sky-300 bg-sky-50 text-sky-700"
                    : "border-white/80 bg-white/75 text-slate-700 hover:bg-sky-50/60"
                }`}
              >
                {type === "all" ? "All types" : type}
              </button>
            ))}
          </div>
        </section>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Severity</th>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Observed vs Baseline</th>
                  <th className="px-4 py-3 font-medium">Detected</th>
                  <th className="px-4 py-3 font-medium">Cut-off</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {filtered.map((a) => (
                  <AnomalyRows
                    key={a.id}
                    anomaly={a}
                    expanded={expandedId === a.id}
                    onToggle={() => setExpandedId(expandedId === a.id ? null : a.id)}
                    onUpdateStatus={setStatus}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function AnomalyRows({
  anomaly: a,
  expanded,
  onToggle,
  onUpdateStatus,
}: {
  anomaly: LiquidityAnomaly;
  expanded: boolean;
  onToggle: () => void;
  onUpdateStatus: (id: string, status: AnomalyStatus) => void;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className="cursor-pointer transition-colors hover:bg-sky-50/60"
      >
        <td className="px-4 py-3 font-mono font-medium text-slate-900">{a.id}</td>
        <td className="px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-slate-800">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            {a.type}
          </span>
        </td>
        <td className="px-4 py-3">
          <span
            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${SEVERITY_STYLE[a.severity]}`}
          >
            {a.severity}
          </span>
        </td>
        <td className="px-4 py-3">
          <p className="font-mono text-slate-800">{a.account}</p>
          <p className="text-[11px] text-slate-400">{a.bank}</p>
        </td>
        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
          {formatCurrencyCompact(a.amount, a.currency)}
        </td>
        <td className="px-4 py-3">
          <p className="text-slate-700">{a.observed}</p>
          <p className="text-[11px] text-slate-400">
            {a.baseline} • {a.deviation}
          </p>
        </td>
        <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
          {a.detectedAtUtc}
        </td>
        <td className="px-4 py-3">
          <p className="font-mono tabular-nums text-slate-700">{a.cutoffUtc}</p>
          <p
            className={`text-[11px] font-medium ${
              a.minutesToCutoff <= 45 ? "text-rose-600" : "text-amber-700"
            }`}
          >
            {a.minutesToCutoff} min left
          </p>
        </td>
        <td className="px-4 py-3">
          <span
            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[a.status]}`}
          >
            {a.status}
          </span>
        </td>
        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
          {a.status === "open" ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateStatus(a.id, "acknowledged")}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
              >
                <Check className="h-3 w-3" />
                Acknowledge
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(a.id, "escalated")}
                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
              >
                <ArrowUpRight className="h-3 w-3" />
                Escalate
              </button>
            </div>
          ) : a.status === "acknowledged" ? (
            <button
              type="button"
              onClick={() => onUpdateStatus(a.id, "escalated")}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
            >
              <ArrowUpRight className="h-3 w-3" />
              Escalate
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">Escalated</span>
          )}
        </td>
      </tr>
      {expanded && (
        <tr className="bg-sky-50/40">
          <td colSpan={10} className="px-4 py-3">
            <p className="text-xs text-slate-700">{a.detail}</p>
            <p className="mt-1 text-xs text-sky-700">
              <span className="font-medium">Recommended action:</span> {a.recommendedAction}
            </p>
          </td>
        </tr>
      )}
    </>
  );
}
