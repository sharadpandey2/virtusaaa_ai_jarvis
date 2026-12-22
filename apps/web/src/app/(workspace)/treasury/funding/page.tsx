"use client";

import { useState } from "react";
import { CheckCircle2, Landmark, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  INITIAL_FUNDING,
  INITIAL_FUNDING_AUDIT,
  type FundingAuditEntry,
  type FundingOption,
  type FundingStatus,
} from "@/features/treasury/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

const STATUS_STYLE: Record<FundingStatus, string> = {
  suggested: "border-amber-200 bg-amber-50 text-amber-800",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

const STATUS_LABEL: Record<FundingStatus, string> = {
  suggested: "Awaiting sign-off",
  approved: "Approved",
  rejected: "Rejected",
};

function nowUtcLabel(): string {
  const now = new Date();
  return `${String(now.getUTCHours()).padStart(2, "0")}:${String(
    now.getUTCMinutes(),
  ).padStart(2, "0")} UTC`;
}

function pseudoHash(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const a = hash.toString(16).padStart(8, "0");
  const b = ((hash * 2654435761) >>> 0).toString(16).padStart(8, "0");
  return `${a}...${b}`;
}

export default function TreasuryFundingPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const [options, setOptions] = useState<FundingOption[]>(INITIAL_FUNDING);
  const [auditLog, setAuditLog] = useState<FundingAuditEntry[]>(INITIAL_FUNDING_AUDIT);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [approverName, setApproverName] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const reviewOption = options.find((o) => o.id === reviewId && o.status === "suggested") ?? null;
  const canSignOff = Boolean(reviewOption && approverName.trim().length > 0 && confirmed);

  const openReview = (id: string) => {
    setReviewId(id);
    setApproverName("");
    setConfirmed(false);
  };

  const decideFunding = (option: FundingOption, decision: "approved" | "rejected") => {
    const actor = approverName.trim();
    if (!actor || !confirmed) return;

    setOptions((prev) =>
      prev.map((o) => (o.id === option.id ? { ...o, status: decision } : o)),
    );

    const timestamp = nowUtcLabel();
    const entryId = `FA-${1005 + auditLog.length}`;
    const verb = decision === "approved" ? "APPROVED" : "REJECTED";
    const detail =
      decision === "approved"
        ? `${option.facility} ${formatCurrencyCompact(option.amount, option.currency)} from ${option.sourceAccount} to ${option.targetAccount}.`
        : `${option.facility} ${formatCurrencyCompact(option.amount, option.currency)} rejected by reviewer.`;
    const entry: FundingAuditEntry = {
      id: entryId,
      timestampUtc: timestamp,
      actor,
      action: verb,
      fundingId: option.id,
      detail,
      hash: pseudoHash(`${entryId}-${actor}-${timestamp}-${option.id}`),
    };
    setAuditLog((prev) => [entry, ...prev]);

    if (decision === "approved") {
      toast.success(`Funding instruction ${option.id} approved`, {
        description: `Signed off by ${actor}. Dispatched to Settlements with audit trail entry ${entryId}.`,
      });
    } else {
      toast.message(`Funding instruction ${option.id} rejected`, {
        description: `Signed off by ${actor}. Audit trail entry ${entryId} recorded.`,
      });
    }
    setReviewId(null);
    setApproverName("");
    setConfirmed(false);
  };

  const awaitingCount = options.filter((o) => o.status === "suggested").length;
  const approvedCount = options.filter((o) => o.status === "approved").length;

  return (
    <AppShell
      title="Funding & Approval Queue"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Awaiting Sign-off"
            value={awaitingCount}
            hint="Mandatory human approval"
            tone={awaitingCount > 0 ? "text-amber-700" : "text-emerald-700"}
          />
          <StatCard label="Approved Today" value={approvedCount} tone="text-emerald-700" />
          <StatCard
            label="Projected Shortfall"
            value={formatCurrencyCompact(totals.projectedShortfallUsd, "USD")}
            tone="text-rose-600"
          />
          <StatCard
            label="Available Liquidity"
            value={formatCurrencyCompact(totals.availableLiquidityUsd, "USD")}
            tone="text-emerald-700"
          />
        </section>

        {reviewOption && (
          <section className="rounded-xl border border-sky-200 bg-white/85 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-sky-600" />
                  Human Sign-off Required — {reviewOption.id}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {reviewOption.facility} •{" "}
                  {formatCurrencyCompact(reviewOption.amount, reviewOption.currency)} • cost{" "}
                  {reviewOption.costBps} bps • cut-off {reviewOption.cutoffUtc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewId(null)}
                className="rounded-md border border-white/80 bg-white/75 px-2 py-1 text-[11px] text-slate-600"
              >
                Close
              </button>
            </div>

            <div className="mt-3 grid gap-2 rounded-lg border border-sky-100 bg-sky-50/60 p-3 text-xs text-slate-700 sm:grid-cols-2">
              <p>
                <span className="text-slate-500">Source:</span> {reviewOption.sourceAccount}
              </p>
              <p>
                <span className="text-slate-500">Target:</span> {reviewOption.targetAccount}
              </p>
              <p className="sm:col-span-2">
                <span className="text-slate-500">Rationale:</span> {reviewOption.rationale}
              </p>
              <p className="sm:col-span-2">
                <span className="text-slate-500">Requested by:</span> {reviewOption.requestedBy}
              </p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <label
                  htmlFor="treasury-approver-name"
                  className="text-xs font-medium text-slate-700"
                >
                  Approver name (required)
                </label>
                <input
                  id="treasury-approver-name"
                  type="text"
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="Full name of the sign-off officer"
                  className="mt-1 h-9 w-full max-w-sm rounded-lg border border-sky-100 bg-white/80 px-3 text-xs text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-sky-300"
                />
              </div>
            </div>

            <label className="mt-3 flex items-start gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 accent-sky-600"
              />
              <span>
                I confirm this funding decision. My name, the action and the time will be written
                to the audit log.
              </span>
            </label>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canSignOff}
                onClick={() => decideFunding(reviewOption, "approved")}
                className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve &amp; Dispatch
              </button>
              <button
                type="button"
                disabled={!canSignOff}
                onClick={() => decideFunding(reviewOption, "rejected")}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                Reject
              </button>
              {!canSignOff && (
                <span className="text-[11px] text-slate-500">
                  Enter the approver name and tick the confirmation box to enable sign-off.
                </span>
              )}
            </div>
          </section>
        )}

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Facility</th>
                  <th className="px-4 py-3 font-medium">Source → Target</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 text-right font-medium">Cost (bps)</th>
                  <th className="px-4 py-3 font-medium">Cut-off</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {options.map((opt) => (
                  <tr key={opt.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">{opt.id}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <span className="inline-flex items-center gap-1.5">
                        <Landmark className="h-3.5 w-3.5 text-sky-600" />
                        {opt.facility}
                      </span>
                      <p className="mt-0.5 text-[11px] font-normal text-slate-400">
                        {opt.kind === "credit-line-draw" ? "Credit-line draw" : "Liquidity transfer"}
                        {" • "}Requested by {opt.requestedBy}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {opt.sourceAccount} → {opt.targetAccount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrencyCompact(opt.amount, opt.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {opt.costBps} bps
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                      {opt.cutoffUtc}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[opt.status]}`}
                      >
                        {STATUS_LABEL[opt.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {opt.status === "suggested" ? (
                        <button
                          type="button"
                          onClick={() => openReview(opt.id)}
                          className="rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                        >
                          Review &amp; Sign Off
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {opt.status === "approved" ? "Signed off" : "No action"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="border-b border-sky-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Approval Audit Log</h2>
            <p className="text-xs text-slate-500">
              Every sign-off records the actor, action, time, funding ID and hash.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Entry</th>
                  <th className="px-4 py-3 font-medium">Time (UTC)</th>
                  <th className="px-4 py-3 font-medium">Actor</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Funding ID</th>
                  <th className="px-4 py-3 font-medium">Detail</th>
                  <th className="px-4 py-3 font-medium">Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {auditLog.map((entry) => (
                  <tr key={entry.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {entry.id}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                      {entry.timestampUtc}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{entry.actor}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          entry.action === "APPROVED"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : entry.action === "REJECTED"
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-sky-100 bg-sky-50 text-slate-700"
                        }`}
                      >
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{entry.fundingId}</td>
                    <td className="px-4 py-3 text-slate-600">{entry.detail}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                      {entry.hash}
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
