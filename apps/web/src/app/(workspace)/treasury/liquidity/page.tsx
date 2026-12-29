"use client";

import { useMemo, useState } from "react";
import { FlaskConical } from "lucide-react";
import { IntradayPositionChart } from "@/components/charts/intraday-position-chart";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  MIN_OPERATING_BALANCE_USD_M,
  buildStressSeries,
  summarizeStress,
  type StressSummary,
} from "@/features/treasury/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { formatCurrencyCompact } from "@/lib/treasury-data";

const SUMMARY_STYLE: Record<StressSummary["status"], string> = {
  ok: "border-emerald-200 bg-emerald-50 text-emerald-700",
  breach: "border-amber-200 bg-amber-50 text-amber-800",
  critical: "border-rose-200 bg-rose-50 text-rose-700",
};

const SUMMARY_LABEL: Record<StressSummary["status"], string> = {
  ok: "Within floor",
  breach: "Shortfall",
  critical: "Critical shortfall",
};

export default function LiquidityForecastPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, loading, error } = useWorkspaceState("liquidity");
  const [scenarioId, setScenarioId] = useState("base");

  const results = useMemo(
    () =>
      state.stressScenarios.map((scenario) => {
        const series = buildStressSeries(state.forecastSeries, scenario);
        return { scenario, series, summary: summarizeStress(series) };
      }),
    [state.forecastSeries, state.stressScenarios],
  );

  const active =
    results.find((r) => r.scenario.id === scenarioId) ?? results[0] ?? null;

  if (!active) {
    return (
      <AppShell
        title="Forecast & Stress Testing"
        usingSampleData={usingSampleData}
        gatewayOnline={gatewayOnline}
        openExceptionsCount={totals.openExceptions}
      >
        <div className="mx-auto max-w-7xl space-y-6">
          <p className="rounded-xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs text-slate-600">
            {loading
              ? "Loading forecast data from the database..."
              : (error ?? "No forecast data is stored in the database yet.")}
          </p>
        </div>
      </AppShell>
    );
  }

  const forecastRows = active.series.filter(
    (p) => p.forecast !== null && p.bandLow !== null && p.bandHigh !== null,
  );
  const suggestedFunding = state.funding.find((option) => option.status === "suggested");

  return (
    <AppShell
      title="Forecast & Stress Testing"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Stressed Min Balance (p10)"
            value={`₹${active.summary.minBalanceUsdM.toFixed(2)}M`}
            tone={active.summary.status === "ok" ? "text-emerald-700" : "text-rose-600"}
          />
          <StatCard
            label="Shortfall vs Floor"
            value={`₹${active.summary.shortfallUsdM.toFixed(2)}M`}
            hint={`Minimum operating balance ₹${MIN_OPERATING_BALANCE_USD_M.toFixed(2)}M`}
            tone={active.summary.shortfallUsdM > 0 ? "text-rose-600" : "text-emerald-700"}
          />
          <StatCard
            label="First Breach Time"
            value={active.summary.breachTime ? `${active.summary.breachTime} UTC` : "None"}
            tone={active.summary.breachTime ? "text-amber-700" : "text-emerald-700"}
          />
          <StatCard
            label="Active Scenario"
            value={active.scenario.name}
            hint={
              active.scenario.shockUsdM > 0
                ? `₹${active.scenario.shockUsdM.toFixed(2)}M shock from ${active.scenario.shockFromTime} UTC`
                : "No shock applied"
            }
          />
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-sky-600" />
              <h2 className="text-sm font-semibold text-slate-900">Stress Scenarios</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {results.map(({ scenario }) => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => setScenarioId(scenario.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    scenarioId === scenario.id
                      ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                      : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
                  }`}
                >
                  {scenario.name}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-500">{active.scenario.description}</p>
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Intraday Balance Projection &amp; Prediction Interval (p10–p90)
            </h2>
            <p className="text-xs text-slate-500">
              Dashed forecast line with p10–p90 interval • {active.scenario.name}
            </p>
          </div>
          <IntradayPositionChart data={active.series} />

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 text-slate-500">
                <tr>
                  <th className="py-2 font-medium">Time (UTC)</th>
                  <th className="py-2 text-right font-medium">Expected (INR M)</th>
                  <th className="py-2 text-right font-medium">Forecast p50</th>
                  <th className="py-2 text-right font-medium">p10</th>
                  <th className="py-2 text-right font-medium">p90</th>
                  <th className="py-2 text-right font-medium">vs Floor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {forecastRows.map((p) => {
                  const breach = (p.bandLow ?? 0) < MIN_OPERATING_BALANCE_USD_M;
                  return (
                    <tr key={p.time} className="hover:bg-sky-50/60">
                      <td className="py-2 font-mono tabular-nums text-slate-700">{p.time}</td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                        {p.expected.toFixed(2)}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-900">
                        {p.forecast?.toFixed(2)}
                      </td>
                      <td
                        className={`py-2 text-right font-mono tabular-nums ${
                          breach ? "text-rose-600" : "text-slate-700"
                        }`}
                      >
                        {p.bandLow?.toFixed(2)}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                        {p.bandHigh?.toFixed(2)}
                      </td>
                      <td className="py-2 text-right">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            breach
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {breach ? "Below floor" : "Above floor"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Scenario</th>
                <th className="px-4 py-3 text-right font-medium">Shock</th>
                <th className="px-4 py-3 font-medium">From (UTC)</th>
                <th className="px-4 py-3 text-right font-medium">Min p10 (INR M)</th>
                <th className="px-4 py-3 text-right font-medium">Shortfall (INR M)</th>
                <th className="px-4 py-3 font-medium">First Breach</th>
                <th className="px-4 py-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100/70">
              {results.map(({ scenario, summary }) => (
                <tr
                  key={scenario.id}
                  onClick={() => setScenarioId(scenario.id)}
                  className={`cursor-pointer hover:bg-sky-50/60 ${
                    scenario.id === scenarioId ? "bg-sky-50/40" : ""
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">{scenario.name}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                    {scenario.shockUsdM === 0 ? "—" : `-₹${scenario.shockUsdM.toFixed(2)}M`}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                    {scenario.shockFromTime}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                    {summary.minBalanceUsdM.toFixed(2)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono tabular-nums ${
                      summary.shortfallUsdM > 0 ? "text-rose-600" : "text-emerald-700"
                    }`}
                  >
                    {summary.shortfallUsdM.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                    {summary.breachTime ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${SUMMARY_STYLE[summary.status]}`}
                    >
                      {SUMMARY_LABEL[summary.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <h3 className="text-sm font-semibold text-slate-900">Shortfall Windows</h3>
            <p className="mt-1 text-xs text-slate-500">
              {active.summary.breachTime && active.summary.shortfallUsdM > 0
                ? `${active.summary.breachTime} UTC projected p10 balance is ₹${active.summary.minBalanceUsdM.toFixed(2)}M, below the floor by ₹${active.summary.shortfallUsdM.toFixed(2)}M.`
                : "No shortfall window in this scenario."}
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
            <h3 className="text-sm font-semibold text-slate-900">Suggested Funding</h3>
            <p className="mt-1 text-xs text-slate-500">
              {suggestedFunding
                ? `${suggestedFunding.facility} ${formatCurrencyCompact(suggestedFunding.amount, suggestedFunding.currency)} from ${suggestedFunding.sourceAccount} — requires operator confirmation.`
                : "No funding instruction is awaiting sign-off."}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
