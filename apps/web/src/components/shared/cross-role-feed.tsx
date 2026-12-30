"use client";

import { useEffect, useState } from "react";
import { ArrowRightLeft, Check, Radio } from "lucide-react";
import { toast } from "sonner";
import {
  readRoleEvents,
  subscribeRoleEvents,
  type CrossRoleEvent,
} from "@/lib/cross-role-bus";
import { TREASURY_ROLES, type TreasuryRoleId } from "@/lib/role-access";
import { formatCurrencyCompact } from "@/lib/treasury-data";

export function CrossRoleFeed({ role }: { role: TreasuryRoleId }) {
  const [events, setEvents] = useState<CrossRoleEvent[]>([]);
  const [acked, setAcked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const load = () => {
      const all = readRoleEvents();
      setEvents(all.filter((e) => e.to === role || e.to === "all").slice(0, 4));
    };
    load();
    return subscribeRoleEvents(() => load());
  }, [role]);

  if (events.length === 0) return null;

  return (
    <section className="rounded-xl border border-sky-200 bg-gradient-to-r from-sky-50/90 via-white to-indigo-50/60 p-4 shadow-md shadow-sky-100/40">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-sky-800">
          <Radio className="h-3.5 w-3.5 animate-pulse text-sky-600" />
          Live Cross-Role Handoffs
        </h2>
        <span className="text-[11px] font-medium text-sky-600">
          {events.length} active
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {events.map((ev) => {
          const fromLabel = TREASURY_ROLES[ev.from]?.shortLabel ?? ev.from;
          const isAcked = Boolean(acked[ev.id]);
          return (
            <div
              key={ev.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-sky-100 bg-white/90 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-medium text-slate-900">
                  <ArrowRightLeft className="h-3 w-3 shrink-0 text-sky-500" />
                  <span className="truncate">{ev.title}</span>
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  From <span className="font-medium text-slate-700">{fromLabel}</span> · {ev.detail}
                  {typeof ev.amount === "number" && ev.currency
                    ? ` · ${formatCurrencyCompact(ev.amount, ev.currency)}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={isAcked}
                onClick={() => {
                  setAcked((prev) => ({ ...prev, [ev.id]: true }));
                  toast.success(`Acknowledged handoff from ${fromLabel}`);
                }}
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  isAcked
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
                }`}
              >
                <Check className="h-3 w-3" />
                {isAcked ? "Ack'd" : "Ack"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
