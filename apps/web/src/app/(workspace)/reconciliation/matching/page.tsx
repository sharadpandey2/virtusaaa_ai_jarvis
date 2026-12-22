"use client";

import { useState } from "react";
import { CheckCircle2, GitCompareArrows, Scale } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { MATCH_WORKSPACES, type MatchWorkspace } from "@/features/reconciliation/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

type ResolutionAction = "match" | "partial" | "split" | "adjustment" | "write-off";

const ACTION_LABEL: Record<ResolutionAction, string> = {
  match: "Confirm Match",
  partial: "Partial Match",
  split: "Split",
  adjustment: "Adjustment",
  "write-off": "Write-off",
};

const ACTION_STYLE: Record<ResolutionAction, string> = {
  match: "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60",
  partial: "border border-sky-200 bg-white/80 text-sky-700 hover:bg-sky-50",
  split: "border border-sky-200 bg-white/80 text-sky-700 hover:bg-sky-50",
  adjustment: "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
  "write-off": "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
};

interface ResolutionEntry {
  id: string;
  breakId: string;
  action: ResolutionAction;
  detail: string;
  note: string;
  timeUtc: string;
}

function nowUtcLabel(): string {
  const now = new Date();
  return `${String(now.getUTCHours()).padStart(2, "0")}:${String(
    now.getUTCMinutes(),
  ).padStart(2, "0")} UTC`;
}

export default function ReconciliationMatchingPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const [selectedBreakId, setSelectedBreakId] = useState(MATCH_WORKSPACES[0]!.breakId);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [action, setAction] = useState<ResolutionAction | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [resolutions, setResolutions] = useState<ResolutionEntry[]>([]);
  const [resolvedBreaks, setResolvedBreaks] = useState<string[]>([]);

  const workspace: MatchWorkspace =
    MATCH_WORKSPACES.find((w) => w.breakId === selectedBreakId) ?? MATCH_WORKSPACES[0]!;
  const isResolved = resolvedBreaks.includes(workspace.breakId);
  const selectedCandidate =
    workspace.candidates.find((c) => c.id === selectedCandidateId) ?? null;

  const selectBreak = (breakId: string) => {
    setSelectedBreakId(breakId);
    setSelectedCandidateId(null);
    setAction(null);
    setAmount("");
    setNote("");
  };

  const startAction = (next: ResolutionAction) => {
    setAction(next);
    setAmount("");
    setNote("");
  };

  const confirmResolution = () => {
    if (!action) return;
    if (!note.trim()) {
      toast.error("Add a short note before you confirm this action.");
      return;
    }
    if (action !== "match" && action !== "write-off" && !amount.trim()) {
      toast.error("Enter an amount for this resolution action.");
      return;
    }

    const candidateRef = selectedCandidate ? ` using candidate ${selectedCandidate.bankRef}` : "";
    const amountPart =
      amount.trim().length > 0
        ? ` Amount: ${workspace.ledger.currency} ${amount.trim()}.`
        : "";
    const detail = `${ACTION_LABEL[action]} on ${workspace.breakId}${candidateRef}.${amountPart}`;

    const entry: ResolutionEntry = {
      id: `RES-${300 + resolutions.length + 1}`,
      breakId: workspace.breakId,
      action,
      detail,
      note: note.trim(),
      timeUtc: nowUtcLabel(),
    };
    setResolutions((prev) => [entry, ...prev]);
    setResolvedBreaks((prev) => [...prev, workspace.breakId]);
    setAction(null);
    setAmount("");
    setNote("");
    toast.success(`${workspace.breakId} — ${ACTION_LABEL[action]} recorded`, {
      description: "Resolution saved to the analyst outcome log.",
    });
  };

  return (
    <AppShell
      title="Matching & Resolution"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <span className="mr-1 text-xs font-medium text-slate-500">Select break:</span>
          {MATCH_WORKSPACES.map((w) => (
            <button
              key={w.breakId}
              type="button"
              onClick={() => selectBreak(w.breakId)}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                selectedBreakId === w.breakId
                  ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                  : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
              } ${resolvedBreaks.includes(w.breakId) ? "ring-1 ring-emerald-300" : ""}`}
            >
              {w.breakId}
            </button>
          ))}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">{workspace.title}</h2>
            <p className="text-xs text-slate-500">
              Compare the internal ledger entry with the bank statement item.
            </p>
          </div>
          {isResolved && (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              Resolved
            </span>
          )}
        </div>

        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-sky-200 bg-white/80 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-600">
              Internal Ledger Entry
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
              {workspace.ledger.ref}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div>
                <dt className="text-slate-400">Source</dt>
                <dd className="text-slate-700">{workspace.ledger.source}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Amount</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900">
                  {workspace.ledger.amount === 0
                    ? "Not posted"
                    : formatCurrencyCompact(workspace.ledger.amount, workspace.ledger.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Posting date</dt>
                <dd className="font-mono text-slate-700">{workspace.ledger.date}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Value date</dt>
                <dd className="font-mono text-slate-700">{workspace.ledger.valueDate}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Counterparty</dt>
                <dd className="text-slate-700">{workspace.ledger.counterparty}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-400">Narrative</dt>
                <dd className="text-slate-700">{workspace.ledger.narrative}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-pink-200 bg-white/80 p-4 shadow-lg shadow-pink-100/50 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-pink-600">
              Bank / Nostro Statement Item
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
              {workspace.bank.ref}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div>
                <dt className="text-slate-400">Source</dt>
                <dd className="text-slate-700">{workspace.bank.source}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Amount</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900">
                  {workspace.bank.amount === 0
                    ? "Not posted"
                    : formatCurrencyCompact(workspace.bank.amount, workspace.bank.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Posting date</dt>
                <dd className="font-mono text-slate-700">{workspace.bank.date}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Value date</dt>
                <dd className="font-mono text-slate-700">{workspace.bank.valueDate}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Counterparty</dt>
                <dd className="text-slate-700">{workspace.bank.counterparty}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-400">Narrative</dt>
                <dd className="text-slate-700">{workspace.bank.narrative}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
            <Scale className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-semibold text-slate-900">Field Comparison</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Field</th>
                  <th className="px-4 py-2.5 font-medium">Ledger</th>
                  <th className="px-4 py-2.5 font-medium">Bank / Nostro</th>
                  <th className="px-4 py-2.5 text-right font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {workspace.fields.map((f) => (
                  <tr key={f.field}>
                    <td className="px-4 py-2.5 font-medium text-slate-700">{f.field}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{f.ledger}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{f.bank}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          f.matched
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700"
                        }`}
                      >
                        {f.matched ? "Match" : "Mismatch"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div
            className={`border-t px-4 py-3 text-xs ${
              workspace.deterministic.matched
                ? "border-emerald-100 bg-emerald-50/60 text-emerald-800"
                : "border-amber-100 bg-amber-50/60 text-amber-900"
            }`}
          >
            <p className="font-semibold">
              Deterministic rule: {workspace.deterministic.rule} —{" "}
              {workspace.deterministic.matched ? "Matched" : "No deterministic match"}
            </p>
            <p className="mt-0.5">{workspace.deterministic.detail}</p>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
            <GitCompareArrows className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-semibold text-slate-900">Candidate Matches</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Use</th>
                  <th className="px-4 py-2.5 font-medium">Candidate</th>
                  <th className="px-4 py-2.5 font-medium">Source</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                  <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                  <th className="px-4 py-2.5 text-right font-medium">Confidence</th>
                  <th className="px-4 py-2.5 font-medium">Reasons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {workspace.candidates.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-4 text-center text-slate-400">
                      No candidate matches found for this break.
                    </td>
                  </tr>
                )}
                {workspace.candidates.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedCandidateId(c.id)}
                    className={`cursor-pointer hover:bg-sky-50/60 ${
                      selectedCandidateId === c.id ? "bg-sky-50/50" : ""
                    }`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="radio"
                        name="candidate-match"
                        checked={selectedCandidateId === c.id}
                        onChange={() => setSelectedCandidateId(c.id)}
                        aria-label={`Select candidate ${c.bankRef}`}
                        className="h-3.5 w-3.5 accent-sky-600"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {c.bankRef}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.bankSource}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600">{c.date}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrencyCompact(c.amount, c.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-sky-700">
                      {c.confidence}%
                    </td>
                    <td className="px-4 py-3">
                      <ul className="list-inside list-disc space-y-0.5 text-[11px] text-slate-500">
                        {c.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="text-sm font-semibold text-slate-900">Resolution Actions</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {selectedCandidate
              ? `Selected candidate: ${selectedCandidate.bankRef} (${selectedCandidate.confidence}% confidence).`
              : "Select a candidate match above, or start an action without one."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(ACTION_LABEL) as ResolutionAction[]).map((key) => (
              <button
                key={key}
                type="button"
                disabled={isResolved}
                onClick={() => startAction(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${ACTION_STYLE[key]} ${
                  action === key ? "ring-2 ring-sky-300" : ""
                }`}
              >
                {ACTION_LABEL[key]}
              </button>
            ))}
          </div>

          {action && !isResolved && (
            <div className="mt-4 space-y-3 rounded-lg border border-sky-200 bg-sky-50/50 p-4">
              <p className="text-xs font-semibold text-slate-900">
                {ACTION_LABEL[action]} — {workspace.breakId}
              </p>
              {action !== "match" && (
                <div>
                  <label
                    htmlFor="resolution-amount"
                    className="text-[11px] font-medium text-slate-600"
                  >
                    Amount ({workspace.ledger.currency})
                  </label>
                  <input
                    id="resolution-amount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={
                      action === "write-off"
                        ? "Optional write-off amount"
                        : "Enter the matched or adjusted amount"
                    }
                    className="mt-1 h-8 w-full max-w-xs rounded-lg border border-sky-100 bg-white/80 px-2.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-300"
                  />
                </div>
              )}
              <div>
                <label
                  htmlFor="resolution-note"
                  className="text-[11px] font-medium text-slate-600"
                >
                  Analyst note (required)
                </label>
                <input
                  id="resolution-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Explain the reason for this resolution"
                  className="mt-1 h-8 w-full rounded-lg border border-sky-100 bg-white/80 px-2.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-300"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={confirmResolution}
                  className="rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                >
                  Confirm {ACTION_LABEL[action]}
                </button>
                <button
                  type="button"
                  onClick={() => setAction(null)}
                  className="rounded-md border border-white/80 bg-white/75 px-3 py-1.5 text-[11px] text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        {resolutions.length > 0 && (
          <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <div className="border-b border-sky-100 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Resolution Log</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Resolution</th>
                    <th className="px-4 py-2.5 font-medium">Break</th>
                    <th className="px-4 py-2.5 font-medium">Action</th>
                    <th className="px-4 py-2.5 font-medium">Detail</th>
                    <th className="px-4 py-2.5 font-medium">Note</th>
                    <th className="px-4 py-2.5 text-right font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100/70">
                  {resolutions.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-900">{r.id}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">{r.breakId}</td>
                      <td className="px-4 py-2.5 text-slate-700">{ACTION_LABEL[r.action]}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.detail}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.note}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-500">
                        {r.timeUtc}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
