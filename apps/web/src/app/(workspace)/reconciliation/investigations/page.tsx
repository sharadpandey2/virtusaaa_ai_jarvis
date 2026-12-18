"use client";

import { useState } from "react";
import { SearchCode } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { ExceptionDetailPanel } from "@/components/tables/exception-detail-panel";
import { useTreasuryData } from "@/hooks/use-treasury-data";
import { formatCurrencyCompact } from "@/lib/treasury-data";
import type { TreasuryException } from "@/types/treasury";

export default function ReconciliationInvestigationsPage() {
  const { usingSampleData, gatewayOnline, exceptions: initialExceptions, totals } =
    useTreasuryData();
  const [exceptions, setExceptions] = useState<TreasuryException[]>(initialExceptions);
  const [selected, setSelected] = useState<TreasuryException | null>(null);

  const handleResolve = (id: string) => {
    setExceptions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: "resolved" } : item)),
    );
  };

  return (
    <AppShell
      title="Reconciliation Investigations"
      usingSampleData={usingSampleData}
      gatewayOnline={gatewayOnline}
      openExceptionsCount={totals.openExceptions}
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 shadow-lg shadow-sky-100/50">
          <h2 className="text-sm font-semibold text-slate-900">
            Active Break Investigations
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Cross-reference SWIFT MT, ISO 20022 statements, and internal ledger entries. Click any
            case to inspect supporting evidence and confirm resolution.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {exceptions.map((exc) => (
            <button
              key={exc.id}
              type="button"
              onClick={() => setSelected(exc)}
              className="rounded-xl border border-white/80 bg-white/75 backdrop-blur-sm p-5 text-left shadow-lg shadow-sky-100/50 transition-colors hover:border-sky-200 hover:bg-sky-50/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-sky-600">
                  <SearchCode className="h-3.5 w-3.5" />
                  {exc.id} • {exc.type}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {formatCurrencyCompact(exc.amount, exc.currency)}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900">{exc.title}</p>
              <p className="mt-1 text-xs text-slate-500">{exc.probableCause}</p>
              <div className="mt-3 flex items-center justify-between border-t border-sky-100/80 pt-2.5 text-[11px] text-slate-500">
                <span>Owner: {exc.owner}</span>
                <span className="font-mono tabular-nums capitalize">
                  Status: {exc.status.replace("_", " ")}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <ExceptionDetailPanel
        exception={selected}
        onClose={() => setSelected(null)}
        onResolve={handleResolve}
      />
    </AppShell>
  );
}
