"use client";

import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { env } from "@Cash-Liquidity/env/web";
import { BellRing, RefreshCw } from "lucide-react";

interface AlertCase {
  case_id: string;
  entity_id: string;
  severity: string;
  category: string;
  status: string;
  summary: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

function severityClass(severity: string): string {
  if (severity === "CRITICAL") return "border-rose-200 bg-rose-50 text-rose-700";
  if (severity === "HIGH") return "border-amber-200 bg-amber-50 text-amber-800";
  if (severity === "MEDIUM") return "border-sky-200 bg-sky-50 text-sky-700";
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function statusClass(status: string): string {
  if (status === "OPEN") return "border-rose-200 bg-rose-50 text-rose-700";
  if (status === "RESOLVED" || status === "CLOSED") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function metadataText(metadata: Record<string, unknown> | null, key: string): string {
  const value = metadata?.[key];
  if (value === undefined || value === null || value === "") return "—";
  return String(value);
}

interface LiveAlertCasesProps {
  endpoint?: string;
  description?: string;
}

export function LiveAlertCases({
  endpoint = "/api/risk/alert-cases",
  description = "Anomaly alerts created by worker-service from the Kafka pipeline.",
}: LiveAlertCasesProps = {}) {
  const [cases, setCases] = useState<AlertCase[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      const data = (await response.json()) as
        | { alertCases?: AlertCase[] }
        | { error?: string };
      if (!response.ok || !("alertCases" in data) || !data.alertCases) {
        throw new Error(
          "error" in data && data.error
            ? data.error
            : "Could not load alert cases.",
        );
      }
      setCases(data.alertCases);
      setError(null);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load alert cases.",
      );
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
    const socket = io(env.NEXT_PUBLIC_WS_URL, {
      transports: ["websocket", "polling"],
    });
    socket.emit("subscribe", "alerts");
    socket.on("alerts", () => void load());
    socket.on("connect_error", () => {});
    return () => {
      socket.emit("unsubscribe", "alerts");
      socket.disconnect();
    };
  }, [load]);

  return (
    <div className="overflow-hidden rounded-xl border border-white/80 bg-white/75 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 px-5 py-3.5">
        <div>
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BellRing className="h-4 w-4 text-rose-600" />
            Live Alert Cases
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">{description}</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-medium text-sky-700 hover:bg-sky-100"
        >
          <RefreshCw className="h-3 w-3" />
          Refresh
        </button>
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
              <th className="px-4 py-3 font-medium">Case ID</th>
              <th className="px-4 py-3 font-medium">Severity</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Entity</th>
              <th className="px-4 py-3 font-medium">Summary</th>
              <th className="px-4 py-3 font-medium">Transaction</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Seen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-100/70">
            {cases.map((item) => (
              <tr key={item.case_id} className="hover:bg-sky-50/60">
                <td className="px-4 py-3 font-mono font-medium text-slate-900">
                  {item.case_id}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${severityClass(
                      item.severity,
                    )}`}
                  >
                    {item.severity}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700">{item.category}</td>
                <td className="px-4 py-3 font-mono text-slate-600">{item.entity_id}</td>
                <td className="px-4 py-3 text-slate-700">{item.summary}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                  {metadataText(item.metadata, "transactionId")}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusClass(
                      item.status,
                    )}`}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                  {new Date(item.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
            {!loading && cases.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  No alert cases yet. Send a high-value payment from the Settlements live feed
                  to create one.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
