"use client";

import { useState } from "react";
import { CheckCircle2, FileSearch, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { type BriefingClaim } from "@/features/settlements/operations-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildSettlementsSeed } from "@/lib/workspace-model";

const REASON_CODES = [
  "RC-01 Upstream settlement delay",
  "RC-02 Timing mismatch, benign",
  "RC-03 Duplicate instruction",
  "RC-04 Missing SSI reference",
  "RC-05 Partial settlement residual",
  "RC-06 Corridor funding rejection",
];

const STATUS_STYLE: Record<BriefingClaim["status"], string> = {
  unverified: "border-sky-100 bg-sky-50 text-slate-700",
  verified: "border-emerald-200 bg-emerald-50 text-emerald-700",
  discrepancy: "border-rose-200 bg-rose-50 text-rose-700",
};

const INITIAL_STATE = buildSettlementsSeed();

export default function EvidenceAuditVerificationPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply, setState } = useWorkspaceState("settlements", INITIAL_STATE);
  const claims = state.evidenceClaims;
  const log = state.evidenceLog;
  const [expandedId, setExpandedId] = useState<string | null>(
    INITIAL_STATE.evidenceClaims[0]?.id ?? null,
  );

  const validate = async (claim: BriefingClaim) => {
    const allMatch = claim.references.every((r) => r.matchesClaim);
    const result = await apply("evidence.validate", { id: claim.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast[allMatch ? "success" : "warning"](
      `${claim.id} ${allMatch ? "verified against raw references" : "has a reference discrepancy"}`,
      {
        description: allMatch
          ? "All raw message and ledger references support the briefing claim."
          : "One raw reference does not support the claim. Review before you record a reason code.",
      },
    );
  };

  const recordResolution = async (claim: BriefingClaim) => {
    if (claim.status === "unverified") {
      toast.error("Verify the references first", {
        description: "Run the reference check before you record a reason code.",
      });
      return;
    }
    if (!claim.reasonCode) {
      toast.error("Select a resolution reason code");
      return;
    }
    const result = await apply("evidence.recordResolution", { id: claim.id });
    if (result.ok) {
      toast.success(`${claim.id} resolution recorded`, {
        description: "Reason code saved for audit and feedback retraining.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const setReasonCode = async (id: string, reasonCode: string) => {
    setState((prev) => ({
      ...prev,
      evidenceClaims: prev.evidenceClaims.map((claim) =>
        claim.id === id ? { ...claim, reasonCode: reasonCode || null } : claim,
      ),
    }));
    const result = await apply("evidence.setReasonCode", { id, reasonCode });
    if (!result.ok) toast.error(result.error);
  };

  return (
    <AppShell
      title="Evidence & Audit Verification"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileSearch className="h-4 w-4 text-sky-600" />
            Validate AI Briefings Against Raw References
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Check each RAG / GenAI claim against raw camt.052 / camt.053 / camt.054, MT940 / MT942,
            pacs.008 messages and ledger IDs. Then record a resolution reason code for audit and
            model retraining.
          </p>
        </div>

        <div className="space-y-4">
          {claims.map((claim) => {
            const open = expandedId === claim.id;
            const mismatchCount = claim.references.filter((r) => !r.matchesClaim).length;
            return (
              <div
                key={claim.id}
                className="rounded-xl border border-white/80 bg-white/75 p-5 text-xs shadow-lg shadow-sky-100/50 backdrop-blur-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-sky-600">
                        {claim.id}
                      </span>
                      <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {claim.briefingId}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[claim.status]}`}
                      >
                        {claim.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {claim.briefingTitle}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      Case: {claim.caseReference}
                    </p>
                    {state.failures
                      .filter((failure) => claim.caseReference.includes(failure.id))
                      .map((failure) => (
                        <p key={failure.id} className="mt-1 text-[11px] text-slate-500">
                          Upstream {failure.id}:{" "}
                          <span className="font-medium capitalize text-slate-700">
                            {failure.status}
                          </span>
                        </p>
                      ))}
                    {state.remediations
                      .filter((action) => claim.caseReference.includes(action.id))
                      .map((action) => (
                        <p key={action.id} className="mt-1 text-[11px] text-slate-500">
                          Remediation {action.id}:{" "}
                          <span className="font-medium capitalize text-slate-700">
                            {action.status.replaceAll("_", " ")}
                          </span>
                        </p>
                      ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : claim.id)}
                    className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-sky-50"
                  >
                    {open ? "Hide references" : `Show ${claim.references.length} references`}
                  </button>
                </div>

                <p className="mt-3 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2 leading-relaxed text-slate-700">
                  <span className="font-semibold text-slate-900">AI claim: </span>
                  {claim.claim}
                </p>
                <p className="mt-2 text-slate-700">
                  <span className="font-semibold text-slate-900">Proposed conclusion: </span>
                  {claim.conclusion}
                </p>

                {open && (
                  <div className="mt-4 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Raw Message &amp; Ledger References
                    </p>
                    {claim.references.map((ref) => (
                      <div
                        key={ref.id}
                        className={`flex flex-wrap items-start justify-between gap-2 rounded-lg border px-3 py-2 ${
                          ref.matchesClaim
                            ? "border-sky-100 bg-white/80"
                            : "border-rose-200 bg-rose-50/70"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded border border-sky-100 bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                              {ref.standard}
                            </span>
                            <span className="text-[11px] text-slate-500">{ref.source}</span>
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-slate-700">
                            {ref.excerpt}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            ref.matchesClaim
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-rose-200 bg-rose-50 text-rose-700"
                          }`}
                        >
                          {ref.matchesClaim ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {ref.matchesClaim ? "Supports claim" : "Does not support"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-sky-100/80 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      void validate(claim);
                    }}
                    className="rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  >
                    Verify against raw references
                  </button>
                  {mismatchCount > 0 && (
                    <span className="text-[11px] font-medium text-rose-700">
                      {mismatchCount} reference does not support the claim
                    </span>
                  )}
                  <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                    <label
                      htmlFor={`reason-${claim.id}`}
                      className="text-[11px] font-medium text-slate-500"
                    >
                      Resolution reason code
                    </label>
                    <select
                      id={`reason-${claim.id}`}
                      value={claim.reasonCode ?? ""}
                      onChange={(e) => {
                        void setReasonCode(claim.id, e.target.value);
                      }}
                      className="rounded-lg border border-sky-100 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-sky-300 focus:outline-none"
                    >
                      <option value="">Select reason code</option>
                      {REASON_CODES.map((code) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        void recordResolution(claim);
                      }}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                    >
                      Record resolution
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="border-b border-sky-100 px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Recorded Resolutions (Audit Log)
            </h3>
          </div>
          {log.length === 0 ? (
            <p className="px-4 py-6 text-xs text-slate-500">
              No resolutions recorded yet.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Claim ID</th>
                  <th className="px-4 py-3 font-medium">Verification Result</th>
                  <th className="px-4 py-3 font-medium">Reason Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {log.map((entry, index) => (
                  <tr key={`${entry.claimId}-${index}`}>
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {entry.claimId}
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-700">
                      {entry.status}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{entry.reasonCode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppShell>
  );
}
