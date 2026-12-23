"use client";

import { Lock, PenLine, ShieldCheck, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type RemediationAction } from "@/features/settlements/operations-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildSettlementsSeed } from "@/lib/workspace-model";

const STATUS_LABEL: Record<RemediationAction["status"], string> = {
  draft: "Draft",
  awaiting_first_signoff: "Awaiting first sign-off",
  awaiting_second_signoff: "Awaiting second sign-off",
  ready_for_handoff: "Ready for handoff",
};

const STATUS_STYLE: Record<RemediationAction["status"], string> = {
  draft: "border-sky-100 bg-sky-50 text-slate-700",
  awaiting_first_signoff: "border-amber-200 bg-amber-50 text-amber-800",
  awaiting_second_signoff: "border-pink-200 bg-pink-50 text-pink-700",
  ready_for_handoff: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const INITIAL_STATE = buildSettlementsSeed();

export default function RemediationApprovalPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("settlements", INITIAL_STATE);
  const actions = state.remediations;

  const submitForApproval = async (id: string) => {
    const result = await apply("remediations.submit", { id });
    if (result.ok) {
      toast.success(`${id} sent for approval`, {
        description: "The action waits for authorised staff sign-off. AI cannot execute it.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const firstSignoff = async (id: string) => {
    const result = await apply("remediations.firstSignoff", { id });
    if (result.ok) {
      toast.success(`${id} has the first sign-off`, {
        description: "A second authorised signer must approve before handoff.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const secondSignoff = async (id: string) => {
    const result = await apply("remediations.secondSignoff", { id });
    if (result.ok) {
      toast.success(`${id} passed dual sign-off`, {
        description: "Action is ready for an operator to execute in the bank portal.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const readyCount = actions.filter((a) => a.status === "ready_for_handoff").length;
  const pendingCount = actions.filter(
    (a) => a.status === "awaiting_first_signoff" || a.status === "awaiting_second_signoff",
  ).length;

  return (
    <AppShell
      title="Remediation & Approval Execution"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Guardrail: the AI never moves funds.</p>
            <p className="mt-1 leading-relaxed">
              Staff trigger each operational action under role-based access control (RBAC). Every
              action needs two authorised sign-offs. After approval, an operator executes the
              action in the bank portal and records the result.
            </p>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Prepared Actions" value={actions.length} />
          <StatCard label="Waiting for Sign-off" value={pendingCount} tone="text-amber-700" />
          <StatCard label="Ready for Handoff" value={readyCount} tone="text-emerald-700" />
        </section>

        <div className="space-y-4">
          {actions.map((action) => (
            <div
              key={action.id}
              className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs shadow-lg shadow-sky-100/50 backdrop-blur-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-600">
                      {action.id}
                    </span>
                    <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {action.actionType}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[action.status]}`}
                    >
                      {STATUS_LABEL[action.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {action.counterparty}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">{action.reference}</p>
                  {action.reference.includes("UPF-") && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Linked upstream failure:{" "}
                      <span className="font-medium text-slate-700">
                        {state.failures.find((failure) =>
                          action.reference.includes(failure.id),
                        )?.status ?? "not found"}
                      </span>
                    </p>
                  )}
                  {action.reference.includes("DSP-") && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Linked disposition:{" "}
                      <span className="font-medium text-slate-700">
                        {state.dispositions
                          .find((entry) => action.reference.includes(entry.id))
                          ?.status.replaceAll("_", " ") ?? "not found"}
                      </span>
                    </p>
                  )}
                </div>
                <p className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrencyCompact(action.amount, action.currency)}
                </p>
              </div>

              <p className="mt-3 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 leading-relaxed text-slate-700">
                {action.description}
              </p>

              <div className="mt-4 grid gap-3 border-t border-sky-100/80 pt-4 sm:grid-cols-3">
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Required role (RBAC)</p>
                  <p className="mt-1 font-medium text-slate-800">{action.requiredRole}</p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">First sign-off</p>
                  <p className="mt-1 font-medium text-slate-800">
                    {action.firstSigner ?? "Pending"}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">
                    Second authorised sign-off
                  </p>
                  <p className="mt-1 font-medium text-slate-800">
                    {action.secondSigner ?? "Pending"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {action.status === "draft" && (
                  <button
                    type="button"
                    onClick={() => {
                      void submitForApproval(action.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  >
                    <PenLine className="h-3 w-3" />
                    Submit for approval
                  </button>
                )}
                {action.status === "awaiting_first_signoff" && (
                  <button
                    type="button"
                    onClick={() => {
                      void firstSignoff(action.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  >
                    <UserCheck className="h-3 w-3" />
                    Record first sign-off
                  </button>
                )}
                {action.status === "awaiting_second_signoff" && (
                  <button
                    type="button"
                    onClick={() => {
                      void secondSignoff(action.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Record authorised sign-off
                  </button>
                )}
                {action.status === "ready_for_handoff" && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-700">
                    <ShieldCheck className="h-3 w-3" />
                    Approved. Operator executes in the bank portal. No funds moved by AI.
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
