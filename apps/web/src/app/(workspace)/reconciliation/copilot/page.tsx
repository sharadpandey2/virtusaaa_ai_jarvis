"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BrainCircuit, CheckCircle2, Copy, FileText, Send } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import type { ReconciliationState } from "@/lib/workspace-model";
interface CopilotCitation {
  sop_id: string;
  title: string;
  excerpt: string;
  similarity: number;
  source: string;
}

interface CopilotResult {
  briefing: string;
  citations: CopilotCitation[];
  numeric_verification: {
    passed: boolean;
    ungrounded_numbers: number[];
  };
  model_name: string;
  guardrail_passed: boolean;
  latency_ms: number;
  context_metrics?: Record<string, number>;
}

type BreakItem = ReconciliationState["breakQueue"][number];

interface LiveDraft {
  id: string;
  kind: "Bank Inquiry" | "Treasury Escalation";
  recipient: string;
  subject: string;
  body: string;
}

function formatAmount(item: BreakItem): string {
  return `${item.currency || "USD"} ${item.amount.toLocaleString("en-US")}`;
}

function buildDrafts(item: BreakItem): LiveDraft[] {
  const amount = formatAmount(item);
  const reference = item.ledgerRef || item.id;
  return [
    {
      id: `inquiry-${item.id}`,
      kind: "Bank Inquiry",
      recipient: `${item.bank || "Counterparty bank"} — Operations`,
      subject: `Inquiry: ${item.id} — ${amount} on ${item.account}`,
      body: `Dear Operations team,\n\nWe are reviewing break ${item.id} on account ${item.account} (${item.counterparty || "unknown counterparty"}) for ${amount}. Bank reference: ${item.bankRef || reference}. Ledger reference: ${item.ledgerRef || reference}.\n\nBreak summary: ${item.summary || item.category}.\n\nPlease confirm the status and share the payment reference or statement line that supports this posting.\n\nRegards,\nReconciliation Desk`,
    },
    {
      id: `escalation-${item.id}`,
      kind: "Treasury Escalation",
      recipient: "Treasury Desk — Liquidity Manager",
      subject: `Escalation: ${item.id} — ${amount} — ${item.counterparty || item.account}`,
      body: `Hi Treasury Desk,\n\nBreak ${item.id} is ${item.status} on ${item.account} for ${amount} (${item.category}, priority ${item.priority}).\n\nSummary: ${item.summary || "No summary recorded."}\n\nSource: ${item.source || "reconciliation workspace"}.\n\nPlease review the break and decide the next action in the reconciliation queue.\n\nRegards,\nReconciliation Desk`,
    },
  ];
}

export default function ReconciliationCopilotPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("reconciliation");
  const breaks = state.breakQueue;

  const [activeBreakId, setActiveBreakId] = useState(breaks[0]?.id ?? "");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CopilotResult | null>(null);
  const [localDrafts, setLocalDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (breaks.length === 0) return;
    if (!breaks.some((item) => item.id === activeBreakId)) {
      setActiveBreakId(breaks[0]!.id);
    }
  }, [activeBreakId, breaks]);

  const activeBreak = breaks.find((item) => item.id === activeBreakId) ?? breaks[0];
  const drafts = useMemo(() => (activeBreak ? buildDrafts(activeBreak) : []), [activeBreak]);
  const sentIds = state.sentDraftIds;

  useEffect(() => {
    setResult(null);
    setError(null);
  }, [activeBreakId]);

  const draftBody = (draft: LiveDraft) =>
    localDrafts[draft.id] ?? state.draftEdits[draft.id] ?? draft.body;

  const generateBriefing = useCallback(async () => {
    if (!activeBreak || asking) return;
    setAsking(true);
    setError(null);
    try {
      const query = `Break ${activeBreak.id} (${activeBreak.category}) on ${activeBreak.account} for ${formatAmount(activeBreak)}, counterparty ${activeBreak.counterparty || "unknown"}, status ${activeBreak.status}, priority ${activeBreak.priority}. What is the next step and which SOP applies?`;
      const response = await fetch("/api/copilot/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          case_id: activeBreak.id,
          top_k: 4,
        }),
      });
      const data = (await response.json()) as CopilotResult | { error?: string };
      if (!response.ok || !("briefing" in data)) {
        throw new Error(
          "error" in data && data.error
            ? data.error
            : "Could not generate the briefing.",
        );
      }
      setResult(data);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not generate the briefing.",
      );
    } finally {
      setAsking(false);
    }
  }, [activeBreak, asking]);

  const saveDraft = async (draftId: string, body: string) => {
    const outcome = await apply("copilot.saveDraft", { draftId, body });
    if (outcome.ok) {
      setLocalDrafts((prev) => {
        const next = { ...prev };
        delete next[draftId];
        return next;
      });
    } else {
      toast.error(outcome.error);
    }
  };

  const copyDraft = async (draft: LiveDraft) => {
    try {
      await navigator.clipboard.writeText(draftBody(draft));
      toast.success("Draft copied to the clipboard");
    } catch {
      toast.error("Could not copy automatically. Select the text and copy it.");
    }
  };

  const markSent = async (draft: LiveDraft) => {
    const outcome = await apply("copilot.sendDraft", {
      draftId: draft.id,
      body: draftBody(draft),
    });
    if (!outcome.ok) {
      toast.error(outcome.error);
      return;
    }
    setLocalDrafts((prev) => {
      const next = { ...prev };
      delete next[draft.id];
      return next;
    });
    toast.success(`${draft.kind} marked as sent`, {
      description: "Saved to the shared workspace for the break.",
    });
  };

  if (!activeBreak) {
    return (
      <AppShell
        title="Copilot & Escalation"
        usingSampleData={usingSampleData}
        gatewayOnline={gatewayOnline}
        openExceptionsCount={totals.openExceptions}
      >
        <p className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs text-slate-500 shadow-lg shadow-sky-100/50">
          No breaks are available for co-pilot review yet.
        </p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Copilot & Escalation"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <span className="mr-1 text-xs font-medium text-slate-500">Select break:</span>
          {breaks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveBreakId(item.id)}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                activeBreakId === item.id
                  ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                  : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
              }`}
            >
              {item.id} • {item.priority}
            </button>
          ))}
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-sky-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Live Co-Pilot Briefing — {activeBreak.id}
              </h2>
            </div>
            <button
              type="button"
              disabled={asking}
              onClick={() => void generateBriefing()}
              className="rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {asking ? "Working..." : result ? "Regenerate briefing" : "Generate live briefing"}
            </button>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs">
              <p className="text-[11px] font-medium text-slate-500">Counterparty</p>
              <p className="mt-1 font-medium text-slate-800">{activeBreak.counterparty || "—"}</p>
            </div>
            <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs">
              <p className="text-[11px] font-medium text-slate-500">Account</p>
              <p className="mt-1 font-mono text-[11px] font-medium text-slate-800">{activeBreak.account}</p>
            </div>
            <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs">
              <p className="text-[11px] font-medium text-slate-500">Amount</p>
              <p className="mt-1 font-medium text-slate-800">{formatAmount(activeBreak)}</p>
            </div>
            <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs">
              <p className="text-[11px] font-medium text-slate-500">Status</p>
              <p className="mt-1 font-medium capitalize text-slate-800">{activeBreak.status}</p>
            </div>
          </div>
          <p className="mt-3 rounded-lg border border-sky-100 bg-white/80 px-3 py-2 text-xs text-slate-700">
            {activeBreak.summary || activeBreak.category}
          </p>

          {error ? (
            <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          ) : null}

          {result ? (
            <div className="mt-4 space-y-3 rounded-lg border border-sky-100 bg-sky-50/70 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                  Draft only — human review
                </span>
                <span
                  className={
                    result.guardrail_passed
                      ? "rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                      : "rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700"
                  }
                >
                  {result.guardrail_passed ? "Numbers verified" : "Blocked"}
                </span>
                <span className="ml-auto font-mono text-[11px] text-slate-500">
                  {result.model_name} · {result.latency_ms} ms
                </span>
              </div>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800">
                {result.briefing}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Generate a live briefing to get the explanation, next step, and SOP citations for
              this break.
            </p>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <h2 className="text-sm font-semibold text-slate-900">Live Break Context</h2>
            <dl className="mt-3 space-y-2 text-xs">
              {[
                ["Break ID", activeBreak.id],
                ["Category", activeBreak.category],
                ["Bank", activeBreak.bank || "—"],
                ["Ledger reference", activeBreak.ledgerRef || "—"],
                ["Bank reference", activeBreak.bankRef || "—"],
                ["Source", activeBreak.source || "—"],
                ["Confidence", `${activeBreak.confidence}%`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-3 rounded-lg border border-sky-100 bg-white/70 px-3 py-2">
                  <dt className="font-medium text-slate-500">{label}</dt>
                  <dd className="text-right font-mono text-[11px] text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FileText className="h-4 w-4 text-sky-600" />
              Cited SOPs
            </h2>
            {result && result.citations.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {result.citations.map((citation) => (
                  <li
                    key={citation.sop_id}
                    className="rounded-lg border border-sky-100 bg-white/70 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        [{citation.sop_id}] {citation.title}
                      </span>
                      <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 font-mono text-[11px] text-sky-700">
                        score {citation.similarity.toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{citation.excerpt}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-slate-500">
                SOP citations appear here after you generate the live briefing.
              </p>
            )}
          </section>
        </div>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Drafted Inquiries &amp; Escalations</h2>
          {drafts.map((draft) => {
            const isSent = sentIds.includes(draft.id);
            return (
              <div
                key={draft.id}
                className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                      {draft.kind}
                    </span>
                    <p className="mt-2 text-xs font-semibold text-slate-900">{draft.subject}</p>
                    <p className="text-[11px] text-slate-500">To: {draft.recipient}</p>
                  </div>
                  {isSent && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Sent
                    </span>
                  )}
                </div>
                <textarea
                  value={draftBody(draft)}
                  onChange={(e) => {
                    const body = e.target.value;
                    setLocalDrafts((prev) => ({ ...prev, [draft.id]: body }));
                  }}
                  onBlur={(e) => {
                    void saveDraft(draft.id, e.target.value);
                  }}
                  rows={8}
                  className="mt-3 w-full rounded-lg border border-sky-100 bg-white/80 p-3 font-mono text-[11px] leading-relaxed text-slate-700 outline-none focus:border-sky-300"
                  aria-label={`${draft.kind} draft for ${activeBreak.id}`}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void copyDraft(draft);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-white/80 px-3 py-1.5 text-[11px] font-medium text-sky-700 hover:bg-sky-50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Draft
                  </button>
                  <button
                    type="button"
                    disabled={isSent}
                    onClick={() => {
                      void markSent(draft);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Mark as Sent
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}
