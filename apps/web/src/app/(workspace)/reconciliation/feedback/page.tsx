"use client";

import { useState } from "react";
import { ClipboardCheck, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  BREAK_QUEUE,
  INITIAL_DECISIONS,
  MODEL_METRICS,
  RETRAINING_CANDIDATES,
  type AnalystDecision,
  type FeedbackOutcome,
  type RetrainingCandidate,
} from "@/features/reconciliation/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";

const OUTCOME_STYLE: Record<FeedbackOutcome, string> = {
  accepted: "border-emerald-200 bg-emerald-50 text-emerald-700",
  modified: "border-amber-200 bg-amber-50 text-amber-800",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

const RETRAIN_STYLE: Record<RetrainingCandidate["status"], string> = {
  queued: "border-amber-200 bg-amber-50 text-amber-800",
  approved: "border-sky-200 bg-sky-50 text-sky-700",
  deployed: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

function nowUtcLabel(): string {
  const now = new Date();
  return `${String(now.getUTCHours()).padStart(2, "0")}:${String(
    now.getUTCMinutes(),
  ).padStart(2, "0")} UTC`;
}

export default function ReconciliationFeedbackPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const [decisions, setDecisions] = useState<AnalystDecision[]>(INITIAL_DECISIONS);
  const [candidates, setCandidates] = useState<RetrainingCandidate[]>(RETRAINING_CANDIDATES);
  const [captured, setCaptured] = useState(MODEL_METRICS.feedbackCaptured);

  const [breakId, setBreakId] = useState(BREAK_QUEUE[0]!.id);
  const [modelSuggestion, setModelSuggestion] = useState(BREAK_QUEUE[0]!.summary);
  const [analystDecision, setAnalystDecision] = useState("");
  const [outcome, setOutcome] = useState<FeedbackOutcome>("accepted");
  const [analyst, setAnalyst] = useState("");
  const [note, setNote] = useState("");

  const onBreakChange = (id: string) => {
    setBreakId(id);
    const item = BREAK_QUEUE.find((b) => b.id === id);
    if (item) setModelSuggestion(item.summary);
  };

  const submitFeedback = () => {
    if (modelSuggestion.trim().length === 0) {
      toast.error("Enter the model suggestion.");
      return;
    }
    if (analystDecision.trim().length === 0) {
      toast.error("Enter the analyst decision.");
      return;
    }
    if (analyst.trim().length === 0) {
      toast.error("Enter the analyst name.");
      return;
    }

    const entry: AnalystDecision = {
      id: `DEC-${301 + decisions.length}`,
      breakId,
      modelSuggestion: modelSuggestion.trim(),
      analystDecision: analystDecision.trim(),
      outcome,
      analyst: analyst.trim(),
      timestampUtc: nowUtcLabel(),
      note: note.trim() || "No extra note.",
    };
    setDecisions((prev) => [entry, ...prev]);
    setCaptured((prev) => prev + 1);
    setAnalystDecision("");
    setNote("");
    toast.success(`Feedback for ${breakId} recorded`, {
      description: "The outcome is saved for precision and recall evaluation.",
    });
  };

  const approveRetraining = (id: string) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: "approved" } : c)),
    );
    toast.success(`Retraining job ${id} approved`, {
      description: "The model update stays in the controlled review path before deployment.",
    });
  };

  return (
    <AppShell
      title="Feedback & Outcome Capture"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            label="Model Precision"
            value={`${MODEL_METRICS.precision.toFixed(1)}%`}
            hint="Target ≥ 85%"
            tone="text-emerald-700"
          />
          <StatCard
            label="Model Recall"
            value={`${MODEL_METRICS.recall.toFixed(1)}%`}
            hint="Target ≥ 90%"
            tone="text-emerald-700"
          />
          <StatCard
            label="False-Positive Rate"
            value={`${MODEL_METRICS.falsePositiveRate.toFixed(1)}%`}
            hint="Target < 10%"
            tone="text-emerald-700"
          />
          <StatCard
            label="Auto-Match Rate"
            value={`${MODEL_METRICS.autoMatchRate.toFixed(1)}%`}
            hint="Target > 85%"
            tone="text-sky-700"
          />
          <StatCard
            label="Feedback Captured"
            value={captured}
            hint={`${MODEL_METRICS.evaluatedBreaks} breaks evaluated`}
          />
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ClipboardCheck className="h-4 w-4 text-sky-600" />
            Capture Analyst Outcome
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Record the model suggestion and the analyst decision. These outcomes feed precision and
            recall evaluation.
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div>
              <label htmlFor="fb-break" className="text-[11px] font-medium text-slate-600">
                Break
              </label>
              <select
                id="fb-break"
                value={breakId}
                onChange={(e) => onBreakChange(e.target.value)}
                className="mt-1 h-8 w-full rounded-lg border border-sky-100 bg-white/80 px-2.5 text-xs text-slate-900 outline-none focus:border-sky-300"
              >
                {BREAK_QUEUE.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.id} — {b.category} — {b.account}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fb-outcome" className="text-[11px] font-medium text-slate-600">
                Outcome
              </label>
              <select
                id="fb-outcome"
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as FeedbackOutcome)}
                className="mt-1 h-8 w-full rounded-lg border border-sky-100 bg-white/80 px-2.5 text-xs capitalize text-slate-900 outline-none focus:border-sky-300"
              >
                <option value="accepted">Accepted</option>
                <option value="modified">Modified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label htmlFor="fb-suggestion" className="text-[11px] font-medium text-slate-600">
                Model suggestion
              </label>
              <input
                id="fb-suggestion"
                type="text"
                value={modelSuggestion}
                onChange={(e) => setModelSuggestion(e.target.value)}
                className="mt-1 h-8 w-full rounded-lg border border-sky-100 bg-white/80 px-2.5 text-xs text-slate-900 outline-none focus:border-sky-300"
              />
            </div>
            <div>
              <label htmlFor="fb-decision" className="text-[11px] font-medium text-slate-600">
                Analyst decision (required)
              </label>
              <input
                id="fb-decision"
                type="text"
                value={analystDecision}
                onChange={(e) => setAnalystDecision(e.target.value)}
                placeholder="What did the analyst decide?"
                className="mt-1 h-8 w-full rounded-lg border border-sky-100 bg-white/80 px-2.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-300"
              />
            </div>
            <div>
              <label htmlFor="fb-analyst" className="text-[11px] font-medium text-slate-600">
                Analyst name (required)
              </label>
              <input
                id="fb-analyst"
                type="text"
                value={analyst}
                onChange={(e) => setAnalyst(e.target.value)}
                placeholder="Your name"
                className="mt-1 h-8 w-full rounded-lg border border-sky-100 bg-white/80 px-2.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-300"
              />
            </div>
            <div>
              <label htmlFor="fb-note" className="text-[11px] font-medium text-slate-600">
                Note
              </label>
              <input
                id="fb-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Short context for the outcome"
                className="mt-1 h-8 w-full rounded-lg border border-sky-100 bg-white/80 px-2.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-300"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={submitFeedback}
            className="mt-4 rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
          >
            Record Outcome
          </button>
        </section>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="border-b border-sky-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Recorded Decisions</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">ID</th>
                  <th className="px-4 py-2.5 font-medium">Break</th>
                  <th className="px-4 py-2.5 font-medium">Model Suggestion</th>
                  <th className="px-4 py-2.5 font-medium">Analyst Decision</th>
                  <th className="px-4 py-2.5 font-medium">Outcome</th>
                  <th className="px-4 py-2.5 font-medium">Analyst</th>
                  <th className="px-4 py-2.5 font-medium">Note</th>
                  <th className="px-4 py-2.5 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {decisions.map((d) => (
                  <tr key={d.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-2.5 font-mono font-medium text-slate-900">{d.id}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{d.breakId}</td>
                    <td className="px-4 py-2.5 text-slate-600">{d.modelSuggestion}</td>
                    <td className="px-4 py-2.5 text-slate-800">{d.analystDecision}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${OUTCOME_STYLE[d.outcome]}`}
                      >
                        {d.outcome}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{d.analyst}</td>
                    <td className="px-4 py-2.5 text-slate-500">{d.note}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-500">
                      {d.timestampUtc}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 px-4 py-3">
            <div>
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                <SlidersHorizontal className="h-4 w-4 text-sky-600" />
                Controlled Model Updates
              </h2>
              <p className="text-xs text-slate-500">
                Retraining jobs use captured outcomes. Each job needs review before it can deploy.
              </p>
            </div>
            <span className="text-[11px] text-slate-500">
              Last trained: {MODEL_METRICS.lastTrained} • Pending feedback:{" "}
              {MODEL_METRICS.pendingRetraining}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Job</th>
                  <th className="px-4 py-2.5 font-medium">Model</th>
                  <th className="px-4 py-2.5 font-medium">Change</th>
                  <th className="px-4 py-2.5 text-right font-medium">Samples</th>
                  <th className="px-4 py-2.5 font-medium">Expected Impact</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {candidates.map((c) => (
                  <tr key={c.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-2.5 font-mono font-medium text-slate-900">{c.id}</td>
                    <td className="px-4 py-2.5 text-slate-800">{c.model}</td>
                    <td className="px-4 py-2.5 text-slate-600">{c.change}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {c.samples}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{c.expectedImpact}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${RETRAIN_STYLE[c.status]}`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {c.status === "queued" ? (
                        <button
                          type="button"
                          onClick={() => approveRetraining(c.id)}
                          className="rounded-md border border-sky-200 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-50"
                        >
                          Approve Retraining
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {c.status === "approved" ? "Awaiting deployment" : "Deployed"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
