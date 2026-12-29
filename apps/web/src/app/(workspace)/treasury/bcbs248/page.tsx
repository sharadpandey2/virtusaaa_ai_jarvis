"use client";

import { useMemo, useState } from "react";
import { Download, FileCheck2, Flag } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  type BcbsBreachStatus,
  type BcbsResubmissionStatus,
  type BcbsStatus,
} from "@/features/treasury/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";

type BcbsView = "metrics" | "breaches" | "resubmissions";

const VIEW_LABEL: Record<BcbsView, string> = {
  metrics: "Metrics",
  breaches: "Limit Breaches",
  resubmissions: "Resubmission Flags",
};

const METRIC_STATUS_STYLE: Record<BcbsStatus, string> = {
  within_limit: "border-emerald-200 bg-emerald-50 text-emerald-700",
  near_limit: "border-amber-200 bg-amber-50 text-amber-800",
  breach: "border-rose-200 bg-rose-50 text-rose-700",
};

const METRIC_STATUS_LABEL: Record<BcbsStatus, string> = {
  within_limit: "Within limit",
  near_limit: "Near limit",
  breach: "Breach",
};

const SEVERITY_STYLE: Record<string, string> = {
  critical: "border-rose-200 bg-rose-50 text-rose-700",
  high: "border-amber-200 bg-amber-50 text-amber-800",
  medium: "border-sky-100 bg-sky-50 text-slate-700",
};

const BREACH_STATUS_STYLE: Record<BcbsBreachStatus, string> = {
  open: "border-rose-200 bg-rose-50 text-rose-700",
  acknowledged: "border-amber-200 bg-amber-50 text-amber-800",
  escalated: "border-slate-300 bg-slate-100 text-slate-700",
};

const RESUB_STATUS_STYLE: Record<BcbsResubmissionStatus, string> = {
  flagged: "border-rose-200 bg-rose-50 text-rose-700",
  resubmitted: "border-amber-200 bg-amber-50 text-amber-800",
  cleared: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

function downloadCsv(filename: string, header: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (cell: string | number) => `"${String(cell).replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function TreasuryBcbs248Page() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply, loading, error } = useWorkspaceState("liquidity");
  const breaches = state.bcbsBreaches;
  const resubmissions = state.bcbsResubmissions;
  const metrics = state.bcbsMetrics;
  const [view, setView] = useState<BcbsView>("metrics");

  const withinLimit = metrics.filter((m) => m.status === "within_limit").length;
  const openBreaches = breaches.filter((b) => b.status !== "acknowledged").length;
  const openResubmissions = resubmissions.filter((r) => r.status === "flagged").length;
  const peakUtilization =
    metrics.length > 0
      ? Math.max(...metrics.map((m) => m.utilizationPct ?? 0))
      : 0;

  const exportRows = useMemo(() => {
    if (view === "metrics") {
      return {
        filename: "bcbs248-metrics.csv",
        header: [
          "ID",
          "Metric",
          "Definition",
          "Value",
          "Limit",
          "Utilization %",
          "Status",
          "Updated UTC",
        ],
        rows: metrics.map((m) => [
          m.id,
          m.metric,
          m.definition,
          m.value,
          m.limit,
          m.utilizationPct === null ? "" : m.utilizationPct,
          m.status,
          m.updatedUtc,
        ]),
      };
    }
    if (view === "breaches") {
      return {
        filename: "bcbs248-limit-breaches.csv",
        header: [
          "ID",
          "Metric",
          "Limit",
          "Actual",
          "Breach Time UTC",
          "Severity",
          "Owner",
          "Status",
          "Note",
        ],
        rows: breaches.map((b) => [
          b.id,
          b.metric,
          b.limit,
          b.actual,
          b.breachTimeUtc,
          b.severity,
          b.owner,
          b.status,
          b.note,
        ]),
      };
    }
    return {
      filename: "bcbs248-resubmissions.csv",
      header: [
        "ID",
        "Payment Ref",
        "Account",
        "Amount",
        "Reason",
        "Flagged UTC",
        "Resubmit By UTC",
        "Status",
      ],
      rows: resubmissions.map((r) => [
        r.id,
        r.paymentRef,
        r.account,
        r.amount,
        r.reason,
        r.flaggedAtUtc,
        r.resubmitByUtc,
        r.status,
      ]),
    };
  }, [view, breaches, resubmissions, metrics]);

  const handleExport = () => {
    downloadCsv(exportRows.filename, exportRows.header, exportRows.rows);
    toast.success("Compliance view exported", {
      description: `${exportRows.filename} downloaded with ${exportRows.rows.length} rows.`,
    });
  };

  const updateBreach = async (id: string, status: "acknowledged" | "escalated") => {
    const result = await apply("bcbs.breach.setStatus", { id, status });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (status === "acknowledged") toast.success(`Breach ${id} acknowledged`);
    else toast.message(`Breach ${id} escalated to the Risk Office`);
  };

  const updateResubmission = async (id: string, status: "resubmitted" | "cleared") => {
    const result = await apply("bcbs.resubmission.setStatus", { id, status });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (status === "resubmitted") toast.success(`Resubmission ${id} marked as resubmitted`);
    else toast.success(`Resubmission ${id} cleared`);
  };

  return (
    <AppShell
      title="BCBS 248 Monitoring & Reporting"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        {loading && (
          <p className="rounded-xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs text-slate-600">
            Loading BCBS 248 data from the database...
          </p>
        )}
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            {error}
          </p>
        )}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Metrics Within Limit"
            value={`${withinLimit}/${metrics.length}`}
            tone="text-emerald-700"
          />
          <StatCard
            label="Open Limit Breaches"
            value={openBreaches}
            tone={openBreaches > 0 ? "text-rose-600" : "text-emerald-700"}
          />
          <StatCard
            label="Resubmission Flags"
            value={openResubmissions}
            tone={openResubmissions > 0 ? "text-amber-700" : "text-emerald-700"}
          />
          <StatCard
            label="Peak Limit Usage"
            value={`${peakUtilization.toFixed(1)}%`}
            tone={peakUtilization >= 90 ? "text-amber-700" : "text-slate-900"}
          />
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(VIEW_LABEL) as BcbsView[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  view === key
                    ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                    : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
                }`}
              >
                {VIEW_LABEL[key]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV ({VIEW_LABEL[view]})
          </button>
        </section>

        {view === "metrics" && (
          <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
              <FileCheck2 className="h-4 w-4 text-sky-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                BCBS 248 Intraday Liquidity Metrics
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Metric</th>
                    <th className="px-4 py-3 font-medium">Definition</th>
                    <th className="px-4 py-3 text-right font-medium">Value</th>
                    <th className="px-4 py-3 text-right font-medium">Limit</th>
                    <th className="px-4 py-3 font-medium">Utilization</th>
                    <th className="px-4 py-3">
                      <span className="font-medium">Status</span>
                    </th>
                    <th className="px-4 py-3 text-right font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100/70">
                  {metrics.map((m) => (
                    <tr key={m.id} className="hover:bg-sky-50/60">
                      <td className="px-4 py-3 font-mono font-medium text-slate-900">
                        {m.id}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{m.metric}</td>
                      <td className="px-4 py-3 text-slate-500">{m.definition}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                        {m.value}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                        {m.limit}
                      </td>
                      <td className="px-4 py-3">
                        {m.utilizationPct === null ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-sky-100">
                              <div
                                className={`h-full rounded-full ${
                                  m.utilizationPct >= 90
                                    ? "bg-amber-500"
                                    : m.utilizationPct >= 100
                                      ? "bg-rose-500"
                                      : "bg-emerald-500"
                                }`}
                                style={{ width: `${Math.min(100, m.utilizationPct)}%` }}
                              />
                            </div>
                            <span className="font-mono tabular-nums text-slate-600">
                              {m.utilizationPct.toFixed(1)}%
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${METRIC_STATUS_STYLE[m.status]}`}
                        >
                          {METRIC_STATUS_LABEL[m.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                        {m.updatedUtc}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === "breaches" && (
          <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
              <Flag className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-semibold text-slate-900">Limit Breach Register</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Metric</th>
                    <th className="px-4 py-3 font-medium">Limit</th>
                    <th className="px-4 py-3 font-medium">Actual</th>
                    <th className="px-4 py-3 font-medium">Breach Time</th>
                    <th className="px-4 py-3 font-medium">Severity</th>
                    <th className="px-4 py-3 font-medium">Owner</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100/70">
                  {breaches.map((b) => (
                    <tr key={b.id} className="hover:bg-sky-50/60">
                      <td className="px-4 py-3 font-mono font-medium text-slate-900">
                        {b.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{b.metric}</p>
                        <p className="text-[11px] text-slate-500">{b.note}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{b.limit}</td>
                      <td className="px-4 py-3 font-medium text-rose-700">{b.actual}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                        {b.breachTimeUtc}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${SEVERITY_STYLE[b.severity]}`}
                        >
                          {b.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{b.owner}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${BREACH_STATUS_STYLE[b.status]}`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {b.status === "open" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void updateBreach(b.id, "acknowledged")}
                              className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                            >
                              Acknowledge
                            </button>
                            <button
                              type="button"
                              onClick={() => void updateBreach(b.id, "escalated")}
                              className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                            >
                              Escalate
                            </button>
                          </div>
                        ) : b.status === "acknowledged" ? (
                          <button
                            type="button"
                            onClick={() => void updateBreach(b.id, "escalated")}
                            className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                          >
                            Escalate
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Escalated</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === "resubmissions" && (
          <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
              <Flag className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900">Resubmission Flags</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Payment Ref</th>
                    <th className="px-4 py-3 font-medium">Account</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Reason</th>
                    <th className="px-4 py-3 font-medium">Flagged</th>
                    <th className="px-4 py-3 font-medium">Resubmit By</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100/70">
                  {resubmissions.map((r) => (
                    <tr key={r.id} className="hover:bg-sky-50/60">
                      <td className="px-4 py-3 font-mono font-medium text-slate-900">
                        {r.id}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">{r.paymentRef}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">{r.account}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {r.amount}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{r.reason}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                        {r.flaggedAtUtc}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-amber-700">
                        {r.resubmitByUtc}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${RESUB_STATUS_STYLE[r.status]}`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status === "flagged" ? (
                          <button
                            type="button"
                            onClick={() => void updateResubmission(r.id, "resubmitted")}
                            className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                          >
                            Mark Resubmitted
                          </button>
                        ) : r.status === "resubmitted" ? (
                          <button
                            type="button"
                            onClick={() => void updateResubmission(r.id, "cleared")}
                            className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            Clear Flag
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Cleared</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
