"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, X } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type UpstreamFailure } from "@/features/settlements/operations-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildSettlementsSeed } from "@/lib/workspace-model";

const CATEGORY_STYLE: Record<UpstreamFailure["category"], string> = {
  "Trade Delivery": "border-sky-100 bg-sky-50 text-slate-700",
  "Funding Rejection": "border-amber-200 bg-amber-50 text-amber-800",
  "Correspondent Hold": "border-rose-200 bg-rose-50 text-rose-700",
  "Custodian Hold": "border-rose-200 bg-rose-50 text-rose-700",
};

const STATUS_STYLE: Record<UpstreamFailure["status"], string> = {
  new: "border-rose-200 bg-rose-50 text-rose-700",
  triage: "border-amber-200 bg-amber-50 text-amber-800",
  escalated: "border-pink-200 bg-pink-50 text-pink-700",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const INITIAL_STATE = buildSettlementsSeed();

export default function UpstreamFailureTriagePage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("settlements", INITIAL_STATE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const failures = state.failures;
  const selected = failures.find((failure) => failure.id === selectedId) ?? null;

  const openCount = failures.filter((f) => f.status !== "resolved").length;
  const nosCount = failures.filter((f) => f.accountType === "Nostro").length;
  const vosCount = failures.filter((f) => f.accountType === "Vostro").length;

  const setStatus = async (
    id: string,
    status: UpstreamFailure["status"],
    label: string,
  ) => {
    const result = await apply("failures.setStatus", { id, status });
    if (result.ok) {
      toast.success(`${id} ${label}`, {
        description: "Status saved to the shared workspace and the Risk audit trail.",
      });
    } else {
      toast.error(result.error);
    }
  };

  return (
    <AppShell
      title="Upstream Failure Triage"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Open Upstream Failures" value={openCount} tone="text-rose-700" />
          <StatCard label="Causing Nostro Breaks" value={nosCount} />
          <StatCard label="Causing Vostro Breaks" value={vosCount} />
        </section>

        <div className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <AlertTriangle className="h-4 w-4 text-sky-600" />
            Failed or Delayed Deliveries and Holds
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Find the upstream cause of each downstream Nostro or Vostro break. Open a row to see
            the full detail and triage it.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Failure ID</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Source &amp; Reference</th>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 text-right font-medium">Delay</th>
                  <th className="px-4 py-3 font-medium">Downstream Break</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {failures.map((failure) => (
                  <tr
                    key={failure.id}
                    onClick={() => setSelectedId(failure.id)}
                    className="cursor-pointer transition-colors hover:bg-sky-50/60"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {failure.id}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${CATEGORY_STYLE[failure.category]}`}
                      >
                        {failure.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <span className="block">{failure.source}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {failure.reference}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      {failure.account}{" "}
                      <span className="text-[10px] text-slate-400">({failure.accountType})</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrencyCompact(failure.amount, failure.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                      {failure.delayMinutes}m
                    </td>
                    <td className="px-4 py-3 text-slate-700">{failure.downstreamBreak}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[failure.status]}`}
                      >
                        {failure.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Upstream failure ${selected.id} detail`}
        >
          <div className="flex h-full w-full max-w-lg flex-col border-l border-white/80 bg-white/75 shadow-xl backdrop-blur-sm">
            <div className="flex items-start justify-between gap-4 border-b border-sky-100 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    {selected.id}
                  </span>
                  <span
                    className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${CATEGORY_STYLE[selected.category]}`}
                  >
                    {selected.category}
                  </span>
                </div>
                <h2 className="mt-1.5 text-sm font-semibold text-slate-900">
                  {selected.source} — {selected.reference}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close detail panel"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-sky-100 bg-sky-50/70 p-3.5">
                <div>
                  <p className="text-[11px] text-slate-500">Amount</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                    {formatCurrencyCompact(selected.amount, selected.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Account</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                    {selected.account} ({selected.accountType})
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Reported</p>
                  <p className="mt-0.5 font-mono text-sm text-slate-700">{selected.reportedUtc}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Delay</p>
                  <p className="mt-0.5 font-mono text-sm text-amber-700">
                    {selected.delayMinutes}m
                  </p>
                </div>
              </div>

              <section className="space-y-1.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Downstream Break
                </h3>
                <p className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                  <ArrowRight className="h-3.5 w-3.5" />
                  {selected.downstreamBreak}
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  What Happened
                </h3>
                <p className="leading-relaxed text-slate-700">{selected.detail}</p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Next Step
                </h3>
                <p className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 leading-relaxed text-slate-700">
                  {selected.nextStep}
                </p>
              </section>
            </div>

            <div className="flex items-center gap-2 border-t border-sky-100 bg-sky-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => {
                  void setStatus(selected.id, "triage", "moved to triage");
                }}
                className="flex-1 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-2 text-xs font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
              >
                Start Triage
              </button>
              <button
                type="button"
                onClick={() => {
                  void setStatus(selected.id, "escalated", "escalated");
                }}
                className="flex-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                Escalate
              </button>
              <button
                type="button"
                onClick={() => {
                  void setStatus(selected.id, "resolved", "marked resolved");
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Resolve
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
