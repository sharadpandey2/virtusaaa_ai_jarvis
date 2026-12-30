"use client";

import { useEffect, useRef, useState } from "react";
import { env } from "@Cash-Liquidity/env/web";
import { computeOverviewTotals } from "@/lib/treasury-data";
import {
  startDataLoading,
  stopDataLoading,
} from "@/hooks/use-workspace-state";
import type {
  CurrencyPosition,
  CutoffWindow,
  DataFeedHealth,
  IntradayPoint,
  TreasuryException,
} from "@/types/treasury";

interface LiveOverview {
  source?: string;
  positions?: CurrencyPosition[];
  exceptions?: TreasuryException[];
  intradaySeries?: IntradayPoint[];
  cutoffs?: CutoffWindow[];
  feeds?: DataFeedHealth[];
}

function hasLiveData(payload: LiveOverview): boolean {
  return (
    Array.isArray(payload.positions) &&
    Array.isArray(payload.exceptions) &&
    Array.isArray(payload.intradaySeries) &&
    Array.isArray(payload.cutoffs) &&
    Array.isArray(payload.feeds)
  );
}

export function useTreasuryData() {
  const [gatewayOnline, setGatewayOnline] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [positions, setPositions] = useState<CurrencyPosition[]>([]);
  const [exceptions, setExceptions] = useState<TreasuryException[]>([]);
  const [intradaySeries, setIntradaySeries] = useState<IntradayPoint[]>([]);
  const [cutoffs, setCutoffs] = useState<CutoffWindow[]>([]);
  const [feeds, setFeeds] = useState<DataFeedHealth[]>([]);
  const loadToken = useRef<symbol | null>(null);
  if (loadToken.current === null) loadToken.current = Symbol("treasury-data");

  useEffect(() => {
    const token = loadToken.current!;
    startDataLoading(token);
    return () => stopDataLoading(token);
  }, []);

  useEffect(() => {
    if (!loading) stopDataLoading(loadToken.current!);
  }, [loading]);

  useEffect(() => {
    let active = true;

    const loadLiveOverview = async () => {
      try {
        const res = await fetch("/api/treasury/overview", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const payload = (await res.json()) as LiveOverview;
        if (!active || !hasLiveData(payload)) return;
        setPositions(payload.positions ?? []);
        setExceptions(payload.exceptions ?? []);
        setIntradaySeries(payload.intradaySeries ?? []);
        setCutoffs(payload.cutoffs ?? []);
        setFeeds(payload.feeds ?? []);
      } catch {
        // Keep the empty state. Sample data is never shown.
      } finally {
        if (active) setLoading(false);
      }
    };

    const checkGateway = async () => {
      try {
        const res = await fetch(`${env.NEXT_PUBLIC_SERVER_URL}/health`);
        if (active) setGatewayOnline(res.ok);
      } catch {
        if (active) setGatewayOnline(false);
      }
    };

    void checkGateway();
    void loadLiveOverview();
    return () => {
      active = false;
    };
  }, []);

  const totals = computeOverviewTotals(positions, exceptions, feeds);

  return {
    loading,
    gatewayOnline,
    usingSampleData: false,
    positions,
    exceptions,
    intradaySeries,
    cutoffs,
    feeds,
    totals,
  };
}
