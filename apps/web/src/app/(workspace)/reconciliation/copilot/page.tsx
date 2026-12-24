"use client";

import { useState } from "react";
import { BrainCircuit, CheckCircle2, Copy, FileText, Send } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { COPILOT_CASES } from "@/features/reconciliation/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildReconciliationSeed } from "@/lib/workspace-model";

const INITIAL_STATE = buildReconciliationSeed();

export default function ReconciliationCopilotPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("reconciliation", INITIAL_STATE);
  const [activeCaseId, setActiveCaseId] = useState(COPILOT_CASES[0]!.caseId);
  const activeCase =
    COPILOT_CASES.find((c) => c.caseId === activeCaseId) ?? COPILOT_CASES[0]!;

  const [localDrafts, setLocalDrafts] = useState<Record<string, string>>({});
  const draftBody = (draftId: string, fallback: string) =>
    localDrafts[draftId] ?? state.draftEdits[draftId] ?? fallback;
  const sentIds = state.sentDraftIds;

  const saveDraft = async (draftId: string, body: string) => {
    const result = await apply("copilot.saveDraft", { draftId, body });
    if (result.ok) {
      setLocalDrafts((prev) => {
        const next = { ...prev };
        delete next[draftId];
        return next;
      });
    } else {
      toast.error(result.error);
    }
  };

  const copyDraft = async (draftId: string, fallback: string) => {
    const text = draftBody(draftId, fallback);
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Draft copied to the clipboard");
    } catch {
      toast.error("Could not copy automatically. Select the text and copy it.");
    }
  };

  const markSent = async (draftId: string, fallback: string, label: string) => {
    const result = await apply("copilot.sendDraft", {
      draftId,
      body: draftBody(draftId, fallback),
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setLocalDrafts((prev) => {
      const next = { ...prev };
      delete next[draftId];
      return next;
    });
    toast.success(`${label} marked as sent`, {
      description: "Saved to the shared workspace for the case.",
    });
  };

  return (
    <AppShell
      title="Copilot & Escalation"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <span className="mr-1 text-xs font-medium text-slate-500">Select case:</span>
          {COPILOT_CASES.map((c) => (
            <button
              key={c.caseId}
              type="button"
              onClick={() => setActiveCaseId(c.caseId)}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                activeCaseId === c.caseId
                  ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                  : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
              }`}
            >
              {c.caseId} • {c.breakId}
            </button>
          ))}
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Cited Explanation — {activeCase.title}
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700">
            {activeCase.explanation}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {activeCase.citations.map((c) => (
              <span
                key={c.id}
                className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 font-mono text-[11px] text-sky-700"
              >
                [{c.id}] {c.source}
              </span>
            ))}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <h2 className="text-sm font-semibold text-slate-900">Citations &amp; Evidence</h2>
            <ul className="mt-3 space-y-2">
              {activeCase.citations.map((c) => (
                <li
                  key={c.id}
                  className="rounded-lg border border-sky-100 bg-white/70 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      [{c.id}] {c.source}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                        c.trust === "Verified"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {c.trust}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">{c.reference}</p>
                  <p className="mt-1 text-slate-700">“{c.excerpt}”</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FileText className="h-4 w-4 text-sky-600" />
              Policy Context
            </h2>
            <ul className="mt-3 space-y-2">
              {activeCase.policies.map((p) => (
                <li
                  key={p.id}
                  className="rounded-lg border border-sky-100 bg-white/70 p-3 text-xs"
                >
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">{p.document}</p>
                  <p className="mt-1 text-slate-700">{p.body}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Drafted Inquiries &amp; Escalations</h2>
          {activeCase.drafts.map((draft) => {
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
                  value={draftBody(draft.id, draft.body)}
                  onChange={(e) => {
                    const body = e.target.value;
                    setLocalDrafts((prev) => ({ ...prev, [draft.id]: body }));
                  }}
                  onBlur={(e) => {
                    void saveDraft(draft.id, e.target.value);
                  }}
                  rows={8}
                  className="mt-3 w-full rounded-lg border border-sky-100 bg-white/80 p-3 font-mono text-[11px] leading-relaxed text-slate-700 outline-none focus:border-sky-300"
                  aria-label={`${draft.kind} draft for ${activeCase.caseId}`}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void copyDraft(draft.id, draft.body);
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
                      void markSent(draft.id, draft.body, draft.kind);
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
