"use client";

import { useEffect, useState } from "react";
import { env } from "@Cash-Liquidity/env/web";
import { computeOverviewTotals } from "@/lib/treasury-data";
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
  const [usingSampleData, setUsingSampleData] = useState<boolean>(false);
  const [positions, setPositions] = useState<CurrencyPosition[]>([]);
  const [exceptions, setExceptions] = useState<TreasuryException[]>([]);
  const [intradaySeries, setIntradaySeries] =
    useState<IntradayPoint[]>([]);
  const [cutoffs, setCutoffs] = useState<CutoffWindow[]>([]);
  const [feeds, setFeeds] = useState<DataFeedHealth[]>([]);

  useEffect(() => {
    let active = true;

    const loadLiveOverview = async () => {
      try {
        const res = await fetch("/api/treasury/overview", {
          cache: "no-store",
        });
        if (!active) return;
        if (!res.ok) {
          setUsingSampleData(false);
          return;
        }
        const payload = (await res.json()) as LiveOverview;
        if (!active) return;
        if (!hasLiveData(payload)) {
          setUsingSampleData(false);
          return;
        }
        setPositions(payload.positions ?? []);
        setExceptions(payload.exceptions ?? []);
        setIntradaySeries(payload.intradaySeries ?? []);
        setCutoffs(payload.cutoffs ?? []);
        setFeeds(payload.feeds ?? []);
        setUsingSampleData(false);
      } catch {
        if (active) setUsingSampleData(false);
      }
    };

    const check = async () => {
      const checkGateway = (async () => {
        try {
          const res = await fetch(`${env.NEXT_PUBLIC_SERVER_URL}/health`);
          if (active) setGatewayOnline(res.ok);
        } catch {
          if (active) setGatewayOnline(false);
        }
      })();
      await Promise.all([checkGateway, loadLiveOverview()]);
      if (active) setLoading(false);
    };

    void check();
    return () => {
      active = false;
    };
  }, []);

  const totals = computeOverviewTotals(positions, exceptions, feeds);

  return {
    loading,
    gatewayOnline,
    usingSampleData,
    positions,
    exceptions,
    intradaySeries,
    cutoffs,
    feeds,
    totals,
  };
}