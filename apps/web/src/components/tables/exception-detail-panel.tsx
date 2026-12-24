"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, Edit3, ShieldAlert, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import type { TreasuryException } from "@/types/treasury";

export function ExceptionDetailPanel({
  exception,
  onClose,
  onResolve,
}: {
  exception: TreasuryException | null;
  onClose: () => void;
  onResolve: (
    id: string,
    action: "accepted" | "modified" | "rejected",
    note?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [pendingAction, setPendingAction] = useState<
    "accepted" | "modified" | "rejected" | null
  >(null);
  const [modifyNote, setModifyNote] = useState("");

  useEffect(() => {
    setPendingAction(null);
    setModifyNote("");
  }, [exception?.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!exception) return null;

  const confirmAction = async () => {
    if (!pendingAction) return;
    const result = await onResolve(exception.id, pendingAction, modifyNote || undefined);
    if (!result.ok) {
      toast.error(result.error ?? "Could not save the decision.");
      return;
    }
    toast.success(`Exception ${exception.id} ${pendingAction}`, {
      description: "Saved to the shared workspace and audit log.",
    });
    setPendingAction(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[1px] transition-opacity duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={`Exception ${exception.id} detail`}
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-white/80 bg-white/75 backdrop-blur-sm shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-sky-100 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-500">
                {exception.id}
              </span>
              <span className="rounded border border-sky-100 bg-sky-50/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                {exception.incidentGroupId}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium capitalize text-rose-700">
                <ShieldAlert className="h-3 w-3" />
                {exception.severity}
              </span>
            </div>
            <h2 className="mt-1.5 text-sm font-semibold text-slate-900">
              {exception.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-sky-100 bg-sky-50/70/70 p-3.5">
            <div>
              <p className="text-[11px] text-slate-500">Exposure Amount</p>
              <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                {formatCurrencyCompact(exception.amount, exception.currency)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Cut-off &amp; SLA</p>
              <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-amber-700">
                {exception.cutoffTimeUtc} ({exception.slaRemainingMinutes}m)
              </p>
            </div>
          </div>

          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Plain-Language Summary
            </h3>
            <p className="leading-relaxed text-slate-700">{exception.summary}</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Financial Impact
            </h3>
            <p className="leading-relaxed text-slate-700">{exception.financialImpact}</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Probable Cause
            </h3>
            <p className="leading-relaxed text-slate-700">{exception.probableCause}</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Supporting Evidence
            </h3>
            <ul className="space-y-1.5">
              {exception.evidence.map((item) => (
                <li
                  key={item}
                  className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 text-slate-700"
                >
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Recommended Steps
            </h3>
            <ol className="list-inside list-decimal space-y-1 text-slate-700">
              {exception.recommendedSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          {pendingAction && (
            <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="font-semibold text-amber-900">
                Confirm action: <span className="capitalize">{pendingAction}</span>
              </p>
              <p className="text-amber-800">
                Actions affecting cash positions or settlements require explicit operator confirmation.
              </p>
              {pendingAction === "modified" && (
                <input
                  type="text"
                  value={modifyNote}
                  onChange={(e) => setModifyNote(e.target.value)}
                  placeholder="Enter adjusted amount or routing note..."
                  className="w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:outline-none"
                />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void confirmAction();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirm &amp; Execute
                </button>
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="rounded-lg border border-sky-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-sky-50/60"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-sky-100 bg-sky-50/70 px-6 py-3.5">
          <button
            type="button"
            onClick={() => setPendingAction("accepted")}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-2 text-xs font-medium text-white shadow-md shadow-pink-200/60 transition-colors hover:from-sky-400 hover:to-pink-400"
          >
            <Check className="h-3.5 w-3.5" />
            Accept
          </button>
          <button
            type="button"
            onClick={() => setPendingAction("modified")}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-sky-50"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Modify
          </button>
          <button
            type="button"
            onClick={() => setPendingAction("rejected")}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
          >
            <XCircle className="h-3.5 w-3.5" />
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}
