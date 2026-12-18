"use client";

import { IntradayPositionChart } from "@/components/charts/intraday-position-chart";
import { AppShell } from "@/components/layout/app-shell";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function LiquidityForecastPage() {
  const { usingSampleData, gatewayOnline, intradaySeries, totals } = useTreasuryData();

  return (
    <AppShell
      title="Liquidity Forecast"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Projected Intraday Balance &amp; Confidence Band
              </h2>
              <p className="text-xs text-slate-500">
                Dashed forecast line with p10–p90 confidence band • Target shortfall recall &gt;90%
              </p>
            </div>
            <span className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-rose-700">
              Shortfall Window: 15:00–16:00 UTC ({formatCurrencyCompact(totals.projectedShortfallUsd, "USD")})
            </span>
          </div>
          <IntradayPositionChart data={intradaySeries} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
            <h3 className="text-sm font-semibold text-slate-900">Shortfall Windows</h3>
            <p className="mt-1 text-xs text-slate-500">
              15:30 UTC projected p10 dips to USD 94.10M due to unsettled DvP delivery #CS-88412.
            </p>
          </div>
          <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
            <h3 className="text-sm font-semibold text-slate-900">Suggested Funding</h3>
            <p className="mt-1 text-xs text-slate-500">
              Draw USD 5.00M intraday repo from Citibank Custody (CUST-USD-0411) — requires operator confirmation.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
