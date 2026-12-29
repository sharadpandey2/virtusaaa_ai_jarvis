"use client";

import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { env } from "@Cash-Liquidity/env/web";

interface AlertCaseItem {
  id: number;
  caseId: string;
  entityId: string;
  severity: string;
  category: string;
  status: string;
  summary: string;
  createdAt: string;
}

export function LiveAlertCases() {
  const [cases, setCases] = useState<AlertCaseItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCases = useCallback(async () => {
    try {
      const res = await fetch("/api/cases", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cases?: AlertCaseItem[] };
      setCases(data.cases ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCases();
    const socket = io(env.NEXT_PUBLIC_WS_URL, {
      transports: ["websocket", "polling"],
    });
    socket.emit("subscribe", "alerts");
    socket.on("alerts", () => void loadCases());
    socket.on("connect_error", () => {});
    return () => {
      socket.emit("unsubscribe", "alerts");
      socket.disconnect();
    };
  }, [loadCases]);

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Live AI Alert Cases</h3>
        <button
          type="button"
          onClick={() => void loadCases()}
          className="rounded-md border border-border px-2.5 py-1 text-xs hover:bg-muted"
        >
          Refresh
        </button>
      </div>
      {loading ? (
        <p className="text-xs text-muted-foreground">Loading live alert cases...</p>
      ) : cases.length === 0 ? (
        <p className="text-xs text-muted-foreground">No live AI alert cases yet.</p>
      ) : (
        <div className="space-y-2">
          {cases.slice(0, 8).map((c) => (
            <div key={c.caseId} className="rounded-lg border border-border/60 p-2.5 text-xs">
              <div className="flex items-center justify-between font-medium">
                <span>{c.caseId} · {c.entityId}</span>
                <span className="uppercase text-amber-500">{c.severity}</span>
              </div>
              <p className="mt-1 text-muted-foreground">{c.summary}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
