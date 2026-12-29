"use client";

import { CheckCircle2, Repeat, XCircle } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type PatternTag } from "@/features/settlements/operations-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";

const TYPE_STYLE: Record<PatternTag["patternType"], string> = {
  "Settlement Lag": "border-amber-200 bg-amber-50 text-amber-800",
  "Holiday Quirk": "border-sky-100 bg-sky-50 text-slate-700",
  "Cut-off Quirk": "border-pink-200 bg-pink-50 text-pink-700",
};

const STATUS_STYLE: Record<PatternTag["status"], string> = {
  proposed: "border-amber-200 bg-amber-50 text-amber-800",
  applied: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function PatternFeedbackPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("settlements");
  const tags = state.patternTags;

  const proposedCount = tags.filter((t) => t.status === "proposed").length;
  const appliedCount = tags.filter((t) => t.status === "applied").length;
  const pendingCount = tags.filter((t) => t.status === "rejected").length;

  const updateStatus = async (id: string, status: PatternTag["status"]) => {
    const result = await apply("patterns.setStatus", { id, status });
    if (result.ok) {
      toast.success(
        status === "applied" ? `${id} feedback applied` : `${id} feedback rejected`,
        {
          description:
            status === "applied"
              ? "The linked rule is updated and logged in the audit trail."
              : "Tag kept for reference. No rule change was made.",
        },
      );
    } else {
      toast.error(result.error);
    }
  };

  return (
    <AppShell
      title="Counterparty & Cut-off Pattern Feedback"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Proposed Pattern Changes" value={proposedCount} tone="text-amber-700" />
          <StatCard label="Applied Changes" value={appliedCount} tone="text-emerald-700" />
          <StatCard label="Rejected Tags" value={pendingCount} tone="text-slate-600" />
        </section>

        <div className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Repeat className="h-4 w-4 text-sky-600" />
            Recurring Counterparty &amp; Cut-off Quirks
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Tag recurring settlement lags and holiday or cut-off quirks. Apply a tag to update
            the counterparty tolerance, alert suppression policy, or retraining dataset.
          </p>
        </div>

        <div className="space-y-4">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs shadow-lg shadow-sky-100/50 backdrop-blur-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-600">
                      {tag.id}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${TYPE_STYLE[tag.patternType]}`}
                    >
                      {tag.patternType}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[tag.status]}`}
                    >
                      {tag.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {tag.counterparty}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">{tag.rail}</p>
                </div>
                <div className="flex gap-4 text-right">
                  <div>
                    <p className="text-[11px] text-slate-500">Average lag</p>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-amber-700">
                      {tag.averageLagMinutes}m
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Occurrences</p>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
                      {tag.occurrences}
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-3 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 leading-relaxed text-slate-700">
                {tag.observation}
              </p>

              <div className="mt-4 grid gap-3 border-t border-sky-100/80 pt-4 sm:grid-cols-3">
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Feedback target</p>
                  <p className="mt-1 font-medium text-slate-800">{tag.proposedChange}</p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Current setting</p>
                  <p className="mt-1 font-medium text-slate-800">{tag.currentValue}</p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Proposed setting</p>
                  <p className="mt-1 font-medium text-slate-800">{tag.proposedValue}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {tag.status === "proposed" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        void updateStatus(tag.id, "applied");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Apply feedback
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void updateStatus(tag.id, "rejected");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="h-3 w-3" />
                      Reject tag
                    </button>
                  </>
                ) : (
                  <span className="text-[11px] text-slate-500">
                    {tag.status === "applied"
                      ? `Applied: ${tag.currentValue} → ${tag.proposedValue}.`
                      : "Rejected: no rule change."}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
