"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, ShieldAlert } from "lucide-react";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  LADDER_RISK_LABEL,
  LADDER_RISK_STYLE,
  getLadderMetrics,
  type LadderRisk,
} from "@/features/treasury/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const CUTOFF_STYLE: Record<string, string> = {
  critical: "border-rose-200 bg-rose-50 text-rose-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  healthy: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const RISK_ORDER: LadderRisk[] = ["low", "medium", "high", "critical"];

export default function CashPositionPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<"all" | LadderRisk>("all");
  const { usingSampleData, gatewayOnline, cutoffs, totals } = useTreasuryData();
  const { state, loading, error } = useWorkspaceState("liquidity");

  const [timers, setTimers] = useState<Record<string, number>>(() =>
    Object.fromEntries(cutoffs.map((c) => [c.id, c.minutesRemaining * 60])),
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setTimers((prev) => {
        const next: Record<string, number> = {};
        for (const [id, value] of Object.entries(prev)) {
          next[id] = Math.max(0, value - 1);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const rows = useMemo(
    () =>
      state.positionLadder.map((row) => ({
        ...row,
        metrics: getLadderMetrics(row),
      })),
    [state.positionLadder],
  );

  const filtered = rows.filter((row) => {
    if (riskFilter !== "all" && row.metrics.risk !== riskFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      row.bank.toLowerCase().includes(q) ||
      row.accountNumber.toLowerCase().includes(q) ||
      row.currency.toLowerCase().includes(q) ||
      row.cutoffRail.toLowerCase().includes(q)
    );
  });

  const totalCashUsd = rows.reduce((sum, r) => sum + r.usdEquivalent, 0);
  const availableLiquidityUsd = rows.reduce(
    (sum, r) => sum + r.metrics.availableUsd,
    0,
  );
  const accountsAtRisk = rows.filter(
    (r) => r.metrics.risk === "high" || r.metrics.risk === "critical",
  ).length;
  const nextCutoffSeconds =
    cutoffs.length > 0
      ? Math.min(...cutoffs.map((c) => timers[c.id] ?? c.minutesRemaining * 60))
      : 0;

  return (
    <AppShell
      title="Cash Position Ladder"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        {loading && (
          <p className="rounded-xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs text-slate-600">
            Loading cash position data from the database...
          </p>
        )}
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            {error}
          </p>
        )}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Cash (USD Eq.)" value={formatCurrencyCompact(totalCashUsd, "USD")} />
          <StatCard
            label="Available Liquidity"
            value={formatCurrencyCompact(availableLiquidityUsd, "USD")}
            tone="text-emerald-700"
          />
          <StatCard
            label="Accounts at Risk"
            value={accountsAtRisk}
            hint={`${rows.length} accounts monitored`}
            tone={accountsAtRisk > 0 ? "text-orange-700" : "text-emerald-700"}
          />
          <StatCard
            label="Next Cut-off"
            value={formatTimer(nextCutoffSeconds)}
            hint="Time remaining (mm:ss)"
            tone={nextCutoffSeconds <= 45 * 60 ? "text-rose-600" : "text-slate-900"}
          />
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-semibold text-slate-900">Cut-off Timers</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {cutoffs.map((cutoff) => (
              <div
                key={cutoff.id}
                className={`rounded-lg border p-3 ${CUTOFF_STYLE[cutoff.status]}`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">{cutoff.rail}</p>
                  <span className="font-mono text-[11px] tabular-nums">{cutoff.currency}</span>
                </div>
                <p className="mt-2 font-mono text-xl font-semibold tabular-nums">
                  {formatTimer(timers[cutoff.id] ?? cutoff.minutesRemaining * 60)}
                </p>
                <p className="mt-1 text-[11px] opacity-80">
                  Cut-off {cutoff.cutoffUtc} • Pending{" "}
                  {formatCurrencyCompact(cutoff.pendingAmount, cutoff.currency)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", ...RISK_ORDER] as const).map((risk) => (
            <button
              key={risk}
              type="button"
              onClick={() => setRiskFilter(risk)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                riskFilter === risk
                  ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                  : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
              }`}
            >
              {risk === "all" ? "All risks" : LADDER_RISK_LABEL[risk]}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Bank &amp; Account</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">CCY</th>
                  <th className="px-4 py-3 text-right font-medium">Opening</th>
                  <th className="px-4 py-3 text-right font-medium">Expected</th>
                  <th className="px-4 py-3 text-right font-medium">Actual</th>
                  <th className="px-4 py-3 text-right font-medium">Gap</th>
                  <th className="px-4 py-3 text-right font-medium">Buffer</th>
                  <th className="px-4 py-3 font-medium">Buffer Use</th>
                  <th className="px-4 py-3 text-right font-medium">Available</th>
                  <th className="px-4 py-3 font-medium">Overdraft Risk</th>
                  <th className="px-4 py-3 font-medium">Cut-off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {filtered.map((row) => {
                  const m = row.metrics;
                  const usePct = Math.min(100, Math.round(m.bufferUtilizationPct));
                  return (
                    <tr key={row.id} className="hover:bg-sky-50/60">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{row.bank}</p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {row.accountNumber}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{row.accountType}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">{row.currency}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                        {formatCurrencyCompact(row.openingBalance, row.currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                        {formatCurrencyCompact(row.expectedBalance, row.currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrencyCompact(row.actualBalance, row.currency)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono tabular-nums ${
                          m.gap > 0 ? "text-rose-600" : "text-emerald-700"
                        }`}
                      >
                        {m.gap === 0
                          ? "—"
                          : `${m.gap > 0 ? "-" : "+"}${formatCurrencyCompact(
                              Math.abs(m.gap),
                              row.currency,
                            )}`}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                        {formatCurrencyCompact(row.liquidityBuffer, row.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-sky-100">
                            <div
                              className={`h-full rounded-full ${
                                usePct >= 85
                                  ? "bg-rose-500"
                                  : usePct >= 70
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                              }`}
                              style={{ width: `${usePct}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-slate-600">
                            {usePct}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-emerald-700">
                        {formatCurrencyCompact(m.available, row.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${LADDER_RISK_STYLE[m.risk]}`}
                        >
                          <ShieldAlert className="h-3 w-3" />
                          {LADDER_RISK_LABEL[m.risk]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono tabular-nums text-slate-700">{row.cutoffUtc}</p>
                        <p className="text-[11px] text-slate-400">{row.cutoffRail}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
