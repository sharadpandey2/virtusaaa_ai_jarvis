"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LiveKafkaFeed } from "@/components/settlements/live-kafka-feed";
import { CrossRoleFeed } from "@/components/shared/cross-role-feed";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { useWorkspaceState } from "@/hooks/use-workspace-state";
import { emitRoleEvent } from "@/lib/cross-role-bus";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export default function SettlementsDashboardPage() {
  const { usingSampleData, gatewayOnline, totals } = useTreasuryData();
  const { state, apply } = useWorkspaceState("settlements");
  const releases = state.releases;
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const cutoffWindows = [...state.queue]
    .sort((a, b) => a.slaMinutes - b.slaMinutes)
    .filter((item, index, all) => all.findIndex((entry) => entry.rail === item.rail) === index)
    .slice(0, 3);

  const approveRelease = async (id: string) => {
    const result = await apply("releases.approve", { id });
    if (result.ok) {
      toast.success(`Settlement ${id} released`, {
        description: "Dual-control signature saved to the shared workspace and Risk audit trail.",
      });
    } else {
      toast.error(result.error);
    }
    setConfirmId(null);
  };

  return (
    <AppShell
      title="Settlements Dashboard"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <CrossRoleFeed role="settlements-specialist" />
        <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-sky-600" />
              Market Cut-off Windows
            </h2>
            <Link
              href={"/settlements/cutoffs" as Route}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
            >
              Open Workflow Queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {cutoffWindows.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-sky-100 bg-sky-50/70 p-4"
              >
                <p className="text-xs font-semibold text-slate-900">{c.rail}</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrencyCompact(c.amount, c.currency)}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {c.cutoffUtc} ({c.slaMinutes}m remaining)
                </p>
                <div className="mt-3 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      emitRoleEvent({
                        from: "settlements-specialist",
                        to: "liquidity-manager",
                        type: "settlement",
                        title: `Liquidity Requested: ${c.rail}`,
                        detail: `Before ${c.cutoffUtc} cut-off`,
                        amount: c.amount,
                        currency: c.currency,
                      });
                      toast.success(`Requested funding from Liquidity Manager for ${c.rail}`);
                    }}
                    className="rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-100"
                  >
                    Request Funds
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      emitRoleEvent({
                        from: "settlements-specialist",
                        to: "recon-analyst",
                        type: "break",
                        title: `Cut-off Check: ${c.rail}`,
                        detail: `Verify matching before ${c.cutoffUtc}`,
                        amount: c.amount,
                        currency: c.currency,
                      });
                      toast.success(`Sent ${c.rail} check to Recon Analyst`);
                    }}
                    className="rounded-md border border-amber-200 bg-white px-2 py-1 text-[11px] font-medium text-amber-700 hover:bg-amber-50"
                  >
                    Notify Recon
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm shadow-lg shadow-sky-100/50">
          <div className="border-b border-sky-100 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Dual-Control Payment Release Queue
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Release ID</th>
                <th className="px-4 py-3 font-medium">Rail</th>
                <th className="px-4 py-3 font-medium">Counterparty</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Cut-off</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100/70">
              {releases.map((rel) => (
                <tr key={rel.id} className="hover:bg-sky-50/60">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">
                    {rel.id}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{rel.rail}</td>
                  <td className="px-4 py-3 text-slate-700">{rel.counterparty}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrencyCompact(rel.amount, rel.currency)}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                    {rel.cutoffUtc}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {rel.status === "released" ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Released
                      </span>
                    ) : confirmId === rel.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void approveRelease(rel.id);
                          }}
                          className="rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-2.5 py-1 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                        >
                          Confirm Release
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="rounded-md border border-white/80 bg-white/75 backdrop-blur-sm px-2 py-1 text-[11px] text-slate-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(rel.id)}
                        className="rounded-md bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400"
                      >
                        Approve Release
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <LiveKafkaFeed />
      </div>
    </AppShell>
  );
}
