"use client";

import { useState } from "react";
import { CheckCircle2, FileSearch, Lock, ShieldAlert, XCircle } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { type AuditReviewEvent } from "@/features/risk/governance-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildRiskSeed } from "@/lib/workspace-model";

const ACTOR_FILTERS: Array<"all" | AuditReviewEvent["actorType"]> = [
  "all",
  "human",
  "llm",
  "service",
];

const INITIAL_STATE = buildRiskSeed();

export default function AuditTrailSodReviewPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("risk", INITIAL_STATE);
  const [filter, setFilter] = useState<"all" | AuditReviewEvent["actorType"]>("all");
  const verified = new Set(state.verifiedEventIds);
  const allEvents = state.auditEvents;
  const sodChecks = state.sodChecks;

  const events = allEvents.filter(
    (event) => filter === "all" || event.actorType === filter,
  );

  const verifyEvent = async (event: AuditReviewEvent) => {
    const clean =
      event.rbacOk && event.tokenized && !event.fundsMovement && event.citationIds.length > 0;
    const result = await apply("audit.verify", { eventId: event.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (clean) {
      toast.success(`${event.id} passed the review`, {
        description: "RBAC is valid, no funds moved, and citations are present.",
      });
    } else {
      toast.error(`${event.id} needs follow-up`, {
        description: "Check the segregation-of-duties flags and citations for this event.",
      });
    }
  };

  const resolveCheck = async (checkId: string) => {
    const result = await apply("sod.resolve", { id: checkId });
    if (result.ok) {
      toast.success(`${checkId} cleared`, {
        description: "The review decision is saved in the audit trail.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const llmEvents = allEvents.filter((e) => e.llmInitiated).length;
  const fundsEvents = allEvents.filter((e) => e.fundsMovement).length;
  const conflicts = sodChecks.filter((c) => c.status === "conflict").length;

  return (
    <AppShell
      title="Audit Trail & Segregation-of-Duties Review"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-900 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">LLM-initiated funds movement: {llmEvents}</p>
              <p className="mt-1 leading-relaxed">
                The AI may draft briefings and route work. It cannot approve or execute a payment.
              </p>
            </div>
          </div>
          <div className="flex gap-3 rounded-xl border border-sky-100 bg-white/75 p-4 text-xs text-slate-700 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <FileSearch className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <p className="font-semibold text-slate-900">
                Copilot controls: PII tokenized, source IDs cited, RBAC sign-off required
              </p>
              <p className="mt-1 leading-relaxed">
                Account numbers and names are tokenized before any LLM call. Every claim carries a
                source ID. No autonomous execution path exists without human sign-off.
              </p>
            </div>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Audit Events Reviewed" value={allEvents.length} />
          <StatCard
            label="Funds Movement Events"
            value={fundsEvents}
            tone={fundsEvents > 0 ? "text-rose-700" : "text-emerald-700"}
            hint="Expected: zero"
          />
          <StatCard
            label="Segregation-of-Duties Conflicts"
            value={conflicts}
            tone={conflicts > 0 ? "text-rose-700" : "text-emerald-700"}
          />
        </section>

        <div className="flex flex-wrap gap-2">
          {ACTOR_FILTERS.map((actor) => (
            <button
              key={actor}
              type="button"
              onClick={() => setFilter(actor)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                filter === actor
                  ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                  : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
              }`}
            >
              {actor === "all" ? "All events" : `${actor} actor`}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {events.map((event) => (
            <div
              key={event.id}
              className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs shadow-lg shadow-sky-100/50 backdrop-blur-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-600">
                      {event.id}
                    </span>
                    <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                      {event.actorType}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {event.timeUtc}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{event.action}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">
                    Actor: {event.actor} · Resource: {event.resource}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void verifyEvent(event);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-medium ${
                    verified.has(event.id)
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  }`}
                >
                  {verified.has(event.id) ? "Reviewed" : "Verify event"}
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4 lg:grid-cols-7">
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Policy ID</p>
                  <p className="mt-1 font-mono text-[11px] font-medium text-slate-800">
                    {event.policyId}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Approver ID</p>
                  <p className="mt-1 font-mono text-[11px] font-medium text-slate-800">
                    {event.approverId}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Immutable log hash</p>
                  <p className="mt-1 font-mono text-[11px] font-medium text-slate-800">
                    {event.immutableLogHash}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">RBAC</p>
                  <p className="mt-1 inline-flex items-center gap-1 font-medium text-emerald-700">
                    {event.rbacOk ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {event.rbacOk ? "Valid" : "Failed"}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">SoD</p>
                  <p
                    className={`mt-1 inline-flex items-center gap-1 font-medium ${
                      event.sodOk ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {event.sodOk ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {event.sodOk ? "Clear" : "Conflict"}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Funds movement</p>
                  <p
                    className={`mt-1 font-medium ${
                      event.fundsMovement ? "text-rose-700" : "text-emerald-700"
                    }`}
                  >
                    {event.fundsMovement ? "Yes" : "No"}
                  </p>
                </div>
                <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                  <p className="text-[10px] font-medium text-slate-500">Tokenized / cited</p>
                  <p className="mt-1 font-medium text-slate-800">
                    {event.tokenized ? "Yes" : "No"} / {event.citationIds.length} source IDs
                  </p>
                </div>
              </div>
              {event.citationIds.length > 0 && (
                <p className="mt-3 font-mono text-[11px] text-slate-500">
                  Citations: {event.citationIds.join(" · ")}
                </p>
              )}
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Segregation-of-Duties Checks
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Check</th>
                  <th className="px-4 py-3 font-medium">Actor</th>
                  <th className="px-4 py-3 font-medium">Conflicting Roles</th>
                  <th className="px-4 py-3 font-medium">Detail</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {sodChecks.map((check) => (
                  <tr key={check.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {check.id}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{check.actor}</td>
                    <td className="px-4 py-3 text-slate-700">{check.conflictingRoles}</td>
                    <td className="px-4 py-3 text-slate-600">{check.detail}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                          check.status === "clear"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700"
                        }`}
                      >
                        {check.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {check.status === "conflict" ? (
                        <button
                          type="button"
                          onClick={() => {
                            void resolveCheck(check.id);
                          }}
                          className="rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-2.5 py-1 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                        >
                          Clear check
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500">No action</span>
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
