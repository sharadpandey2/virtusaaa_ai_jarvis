"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { StatCard } from "@/components/cards/stat-card";
import { AppShell } from "@/components/layout/app-shell";
import {
  CORRIDOR_SWEEPS,
  PAYMENT_INSTRUCTIONS,
  type PaymentInstruction,
} from "@/features/settlements/data";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";

const STATUS_STYLE: Record<PaymentInstruction["status"], string> = {
  queued: "border-sky-100 bg-sky-50 text-slate-700",
  validated: "border-amber-200 bg-amber-50 text-amber-800",
  released: "border-emerald-200 bg-emerald-50 text-emerald-700",
  held: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function SettlementsPaymentsPage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();

  const filtered = PAYMENT_INSTRUCTIONS.filter(
    (item) => statusFilter === "all" || item.status === statusFilter,
  );
  const pendingCount = PAYMENT_INSTRUCTIONS.filter(
    (item) => item.status !== "released",
  ).length;

  return (
    <AppShell
      title="Payments & Corridor Sweeps"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Payment Instructions" value={PAYMENT_INSTRUCTIONS.length} />
          <StatCard label="Pending Release" value={pendingCount} tone="text-amber-700" />
          <StatCard
            label="Ready Corridor Sweeps"
            value={CORRIDOR_SWEEPS.filter((s) => s.status === "ready").length}
            tone="text-emerald-700"
          />
        </section>

        <section className="rounded-xl border border-white/80 bg-white/75 p-5 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <h2 className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Send className="h-4 w-4 text-sky-600" />
            Corridor Sweeps
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {CORRIDOR_SWEEPS.map((sweep) => (
              <div
                key={sweep.id}
                className="rounded-lg border border-sky-100 bg-sky-50/70 p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">{sweep.corridor}</p>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                      sweep.status === "ready"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-sky-100 bg-white text-slate-600"
                    }`}
                  >
                    {sweep.status}
                  </span>
                </div>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrencyCompact(sweep.amount, sweep.currency)}
                </p>
                <p className="mt-1 text-slate-500">
                  {sweep.sourceAccount} → {sweep.targetAccount}
                </p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="flex flex-wrap gap-2">
            {(["all", "queued", "validated", "released", "held"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                  statusFilter === status
                    ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                    : "border border-sky-100 bg-sky-50/70 text-slate-600 hover:bg-sky-50"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">Settlement value date: 18 Dec 2026</span>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Payment ID</th>
                  <th className="px-4 py-3 font-medium">Rail</th>
                  <th className="px-4 py-3 font-medium">Beneficiary</th>
                  <th className="px-4 py-3 font-medium">Corridor</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Value Date</th>
                  <th className="px-4 py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/70">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-sky-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {item.id}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.rail}</td>
                    <td className="px-4 py-3 text-slate-700">{item.beneficiary}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{item.corridor}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrencyCompact(item.amount, item.currency)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                      {item.valueDate}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[item.status]}`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
