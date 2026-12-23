"use client";

import { FileSpreadsheet, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import { SHORTFALL_HISTORY } from "@/features/risk/governance-data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { buildRiskSeed, type BcbsSnapshot } from "@/lib/workspace-model";

const INITIAL_STATE = buildRiskSeed();

export default function Bcbs248ReportingPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply, setState } = useWorkspaceState("risk", INITIAL_STATE);
  const snapshots = state.snapshots;
  const packs = state.reportPacks;
  const exportedPacks = new Set(state.exportedPackIds);

  const reconcile = async (row: BcbsSnapshot) => {
    setState((prev) => ({
      ...prev,
      snapshots: prev.snapshots.map((entry) =>
        entry.snapshotId === row.snapshotId &&
        entry.timeUtc === row.timeUtc &&
        entry.account === row.account
          ? { ...entry, reconciled: true }
          : entry,
      ),
    }));
    const result = await apply("snapshots.reconcile", {
      snapshotId: row.snapshotId,
      timeUtc: row.timeUtc,
      account: row.account,
    });
    if (result.ok) {
      toast.success(`${row.snapshotId} (${row.account}) reconciled`, {
        description: "Ledger and statement balances now match for this snapshot.",
      });
    } else {
      toast.error(result.error);
    }
  };

  const exportPack = async (packId: string) => {
    const result = await apply("packs.export", { packId });
    if (result.ok) {
      toast.success(`${packId} exported`, {
        description: "The pack is ready for the committee and supervisory filing.",
      });
    } else {
      toast.error(`${packId} is not ready to export`, { description: result.error });
    }
  };

  const unreconciled = snapshots.filter((s) => !s.reconciled).length;
  const totalCost = SHORTFALL_HISTORY.length;

  return (
    <AppShell
      title="Regulatory & BCBS 248 Reporting"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Intraday Snapshots" value={snapshots.length} />
          <StatCard
            label="Need Reconciliation"
            value={unreconciled}
            tone={unreconciled > 0 ? "text-rose-700" : "text-emerald-700"}
          />
          <StatCard
            label="Shortfall Events (Month)"
            value={totalCost}
            hint="Overdraft and penalty exposure included"
          />
        </section>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-sky-100 px-4 py-3">
            <FileSpreadsheet className="h-4 w-4 text-sky-600" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Reconciled Intraday Liquidity Snapshots
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Snapshot</th>
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 text-right font-medium">Ledger Balance</th>
                  <th className="px-4 py-3 text-right font-medium">Statement Balance</th>
                  <th className="px-4 py-3 text-right font-medium">Buffer</th>
                  <th className="px-4 py-3 text-right font-medium">Overdraft</th>
                  <th className="px-4 py-3 text-right font-medium">Shortfall</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {snapshots.map((row) => (
                  <tr
                    key={`${row.snapshotId}-${row.account}`}
                    className="hover:bg-sky-50/60"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {row.snapshotId}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                      {row.timeUtc}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{row.account}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                      {row.ledgerBalance}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                      {row.statementBalance}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                      {row.buffer}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                      {row.overdraft}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                        row.shortfallMinutes > 0 ? "text-rose-700" : "text-slate-600"
                      }`}
                    >
                      {row.shortfallMinutes}m
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.reconciled ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          <ShieldCheck className="h-3 w-3" />
                          Reconciled
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            void reconcile(row);
                          }}
                          className="rounded-lg border border-sky-100 bg-sky-50/70 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-sky-50"
                        >
                          Reconcile
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="border-b border-sky-100 px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Shortfall History &amp; Penalty / Overdraft Exposure
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 text-right font-medium">Peak Shortfall</th>
                  <th className="px-4 py-3 text-right font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Cause</th>
                  <th className="px-4 py-3 text-right font-medium">Overdraft Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {SHORTFALL_HISTORY.map((row) => (
                  <tr key={`${row.date}-${row.account}`} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                      {row.date}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{row.account}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-rose-700">
                      {row.peakShortfall}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {row.durationMinutes}m
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.cause}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                      {row.overdraftCost}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Reporting Packs
          </h3>
          <div className="mt-3 space-y-3">
            {packs.map((pack) => (
              <div
                key={pack.packId}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-sky-100 bg-sky-50/70 p-4 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-sky-700">
                      {pack.packId}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                        pack.status === "ready"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {pack.status === "ready" ? "Ready" : "Needs reconciliation"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900">{pack.name}</p>
                  <p className="mt-1 text-slate-600">
                    {pack.audience} · Period {pack.period} · {pack.format}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void exportPack(pack.packId);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-medium ${
                    exportedPacks.has(pack.packId)
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                  }`}
                >
                  {exportedPacks.has(pack.packId) ? "Exported" : "Export pack"}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
