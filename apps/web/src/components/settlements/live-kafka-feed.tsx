"use client";

import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { env } from "@Cash-Liquidity/env/web";
import { Radio, RefreshCw, Send, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { formatCurrencyCompact } from "@/lib/treasury-data";

interface LiveTransaction {
  transaction_id: string;
  entity_id: string;
  account_id: string;
  amount: number;
  currency: string;
  direction: string;
  value_date: string;
  counterparty: string | null;
  source_format: string;
  created_at: string;
  match_status: string | null;
  match_confidence: number | null;
  is_anomaly: boolean | null;
  normalized_risk: number | null;
  alert_cases: number | string;
}

type Preset = "standard" | "high_value";

function badgeClass(value: string | null, kind: "match" | "risk"): string {
  if (kind === "match") {
    if (value === "MATCHED") return "border-emerald-200 bg-emerald-50 text-emerald-700";
    if (value === "PARTIAL") return "border-amber-200 bg-amber-50 text-amber-800";
    if (value === "UNMATCHED") return "border-rose-200 bg-rose-50 text-rose-700";
    return "border-slate-200 bg-slate-50 text-slate-500";
  }
  if (value === "high") return "border-rose-200 bg-rose-50 text-rose-700";
  if (value === "normal") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  return "border-slate-200 bg-slate-50 text-slate-500";
}

export function LiveKafkaFeed() {
  const [transactions, setTransactions] = useState<LiveTransaction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<Preset | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/settlements/live", { cache: "no-store" });
      const data = (await response.json()) as
        | { transactions?: LiveTransaction[] }
        | { error?: string };
      if (!response.ok || !("transactions" in data) || !data.transactions) {
        throw new Error(
          "error" in data && data.error
            ? data.error
            : "Could not load live transactions.",
        );
      }
      setTransactions(data.transactions);
      setError(null);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load live transactions.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const socket = io(env.NEXT_PUBLIC_WS_URL, {
      transports: ["websocket", "polling"],
    });
    socket.emit("subscribe", "transactions");
    socket.on("transactions", () => void load());
    socket.on("connect_error", () => {});
    return () => {
      socket.emit("unsubscribe", "transactions");
      socket.disconnect();
    };
  }, [load]);

  const sendSample = useCallback(
    async (preset: Preset) => {
      setSending(preset);
      try {
        const response = await fetch("/api/settlements/live", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preset }),
        });
        const data = (await response.json()) as
          | { queued?: boolean; eventId?: string; error?: string }
          | { error?: string };
        if (!response.ok || !("queued" in data)) {
          throw new Error(
            "error" in data && data.error
              ? data.error
              : "Could not send the sample transaction.",
          );
        }
        toast.success("Sample transaction sent to Kafka", {
          description: `Topic cash-liquidity.transactions.raw · event ${data.eventId ?? ""}`,
        });
        // Give the worker pipeline a moment to save the normalized transaction.
        window.setTimeout(() => void load(), 1000);
      } catch (caught) {
        toast.error(
          caught instanceof Error ? caught.message : "Could not send the sample transaction.",
        );
      } finally {
        setSending(null);
      }
    },
    [load],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 px-5 py-3.5">
        <div>
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Radio className="h-4 w-4 text-sky-600" />
            Live Kafka Feed
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Raw transaction → Kafka → worker-service parse and score → Postgres → this page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-medium text-sky-700 hover:bg-sky-100"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
          <button
            type="button"
            disabled={sending !== null}
            onClick={() => void sendSample("standard")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-50"
          >
            <Send className="h-3 w-3" />
            {sending === "standard" ? "Sending..." : "Send sample payment"}
          </button>
          <button
            type="button"
            disabled={sending !== null}
            onClick={() => void sendSample("high_value")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-pink-500 px-3 py-1.5 text-[11px] font-medium text-white shadow-md shadow-pink-200/60 hover:from-sky-400 hover:to-pink-400 disabled:opacity-50"
          >
            <TriangleAlert className="h-3 w-3" />
            {sending === "high_value" ? "Sending..." : "Send high-value payment"}
          </button>
        </div>
      </div>

      {error ? (
        <p className="mx-5 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-sky-100 bg-sky-50/70 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Transaction ID</th>
              <th className="px-4 py-3 font-medium">Account</th>
              <th className="px-4 py-3 font-medium">Counterparty</th>
              <th className="px-4 py-3 text-right font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Match</th>
              <th className="px-4 py-3 font-medium">Risk</th>
              <th className="px-4 py-3 text-right font-medium">Cases</th>
              <th className="px-4 py-3 font-medium">Seen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-100/70">
            {transactions.map((tx) => {
              const riskValue =
                tx.is_anomaly === null || tx.is_anomaly === undefined
                  ? null
                  : tx.is_anomaly
                    ? "high"
                    : "normal";
              return (
                <tr key={tx.transaction_id} className="hover:bg-sky-50/60">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">
                    {tx.transaction_id}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{tx.account_id}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {tx.counterparty ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrencyCompact(Number(tx.amount), tx.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(
                        tx.match_status,
                        "match",
                      )}`}
                    >
                      {tx.match_status ?? "pending"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(
                        riskValue,
                        "risk",
                      )}`}
                    >
                      {tx.normalized_risk === null || tx.normalized_risk === undefined
                        ? "pending"
                        : `${tx.is_anomaly ? "anomaly" : "normal"} · ${Number(tx.normalized_risk).toFixed(2)}`}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {Number(tx.alert_cases ?? 0)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                    {new Date(tx.created_at).toLocaleTimeString()}
                  </td>
                </tr>
              );
            })}
            {!loading && transactions.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  No Kafka transactions yet. Send a sample payment to start the pipeline.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
