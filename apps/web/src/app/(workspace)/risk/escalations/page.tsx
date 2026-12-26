"use client";

import { ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type EscalationCase } from "@/features/risk/governance-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import { buildRiskSeed } from "@/lib/workspace-model";

const INITIAL_STATE = buildRiskSeed();

const STATUS_LABEL: Record<EscalationCase["status"], string> = {
  pending: "Awaiting Risk Controller",
  approved: "Approved",
  rejected: "Rejected",
  waiver_granted: "Waiver granted",
};

const STATUS_STYLE: Record<EscalationCase["status"], string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
  waiver_granted: "border-pink-200 bg-pink-50 text-pink-700",
};

export default function ExceptionEscalationPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("risk", INITIAL_STATE);
  const cases = state.escalations;

  const decide = async (id: string, status: EscalationCase["status"]) => {
    const result = await apply("escalations.decide", { id, status });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    const message =
      status === "approved"
        ? "Approved"
        : status === "rejected"
          ? "Rejected"
          : "Waiver granted";
    const approverId =
      result.state.escalations.find((entry) => entry.id === id)?.approverId ??
      "Risk Controller";
    toast.success(`${id} ${message.toLowerCase()}`, {
      description: `Signed by ${approverId}. The decision is in the audit trail and linked policy rules are updated.`,
    });
  };

  const pending = cases.filter((c) => c.status === "pending").length;
  const decided = cases.length - pending;

  return (
    <AppShell
      title="Exception Escalation & Sign-Off"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex gap-3 rounded-xl border border-sky-100 bg-white/75 p-4 text-xs text-slate-700 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold text-slate-900">
              Final risk approval for high-severity cases and policy breaches.
            </p>
            <p className="mt-1 leading-relaxed">
              Treasury and Settlements route cases here: high-severity exceptions, policy breaches,
              repeat duplicate-payment patterns and governance waivers. Your decision is recorded
              with your approver ID and a log hash. You do not move funds.
            </p>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Cases Routed" value={cases.length} />
          <StatCard
            label="Awaiting Your Sign-Off"
            value={pending}
            tone={pending > 0 ? "text-amber-700" : "text-emerald-700"}
          />
          <StatCard label="Decided" value={decided} />
        </section>

        <div className="space-y-4">
          {cases.map((item) => (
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
                      {item.category}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[item.status]}`}
                    >
                      {STATUS_LABEL[item.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Routed from {item.routedFrom} · Requested by {item.requestedBy}
                  </p>
                </div>
                <p className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrencyCompact(item.amount, item.currency)}
                </p>
              </div>

              <p className="mt-3 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 leading-relaxed text-slate-700">
                {item.detail}
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Policy ID</p>
                  <p className="mt-1 font-mono font-medium text-slate-800">{item.policyId}</p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Limit breach</p>
                  <p
                    className={`mt-1 font-mono font-medium ${
                      item.limitBreachPct > 0 ? "text-rose-700" : "text-slate-700"
                    }`}
                  >
                    {item.limitBreachPct > 0
                      ? `+${item.limitBreachPct}%`
                      : "No numeric limit"}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Approver ID</p>
                  <p className="mt-1 font-mono font-medium text-slate-800">
                    {item.approverId ?? "Pending"}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                  <p className="text-[11px] font-medium text-slate-500">Immutable log</p>
                  <p className="mt-1 font-mono text-[11px] font-medium text-slate-800">
                    {item.status === "pending" ? "Not written yet" : "Written on decision"}
                  </p>
                </div>
              </div>

              {item.status === "pending" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void decide(item.id, "approved");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Approve
                  </button>
                  {item.category === "Governance waiver" && (
                    <button
                      type="button"
                      onClick={() => {
                        void decide(item.id, "waiver_granted");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-pink-50 px-3 py-1.5 text-[11px] font-medium text-pink-700 hover:bg-pink-100"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      Grant temporary waiver
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      void decide(item.id, "rejected");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3 w-3" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
