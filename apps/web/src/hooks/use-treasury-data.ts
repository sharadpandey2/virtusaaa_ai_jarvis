"use client";

import { useEffect, useState } from "react";
import { env } from "@Cash-Liquidity/env/web";
import {
  SAMPLE_CUTOFFS,
  SAMPLE_EXCEPTIONS,
  SAMPLE_FEEDS,
  SAMPLE_INTRADAY_SERIES,
  SAMPLE_POSITIONS,
  computeOverviewTotals,
} from "@/lib/treasury-data";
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
  const [usingSampleData, setUsingSampleData] = useState<boolean>(true);
  const [positions, setPositions] = useState<CurrencyPosition[]>(SAMPLE_POSITIONS);
  const [exceptions, setExceptions] = useState<TreasuryException[]>(SAMPLE_EXCEPTIONS);
  const [intradaySeries, setIntradaySeries] =
    useState<IntradayPoint[]>(SAMPLE_INTRADAY_SERIES);
  const [cutoffs, setCutoffs] = useState<CutoffWindow[]>(SAMPLE_CUTOFFS);
  const [feeds, setFeeds] = useState<DataFeedHealth[]>(SAMPLE_FEEDS);

  useEffect(() => {
    let active = true;

    const loadLiveOverview = async () => {
      try {
        const res = await fetch("/api/treasury/overview", {
          cache: "no-store",
        });
        if (!active) return;
        if (!res.ok) {
          setUsingSampleData(true);
          return;
        }
        const payload = (await res.json()) as LiveOverview;
        if (!active) return;
        if (!hasLiveData(payload)) {
          setUsingSampleData(true);
          return;
        }
        setPositions(payload.positions ?? SAMPLE_POSITIONS);
        setExceptions(payload.exceptions ?? SAMPLE_EXCEPTIONS);
        setIntradaySeries(payload.intradaySeries ?? SAMPLE_INTRADAY_SERIES);
        setCutoffs(payload.cutoffs ?? SAMPLE_CUTOFFS);
        setFeeds(payload.feeds ?? SAMPLE_FEEDS);
        setUsingSampleData(false);
      } catch {
        if (active) setUsingSampleData(true);
      }
    };

    const check = async () => {
      try {
        const res = await fetch(`${env.NEXT_PUBLIC_SERVER_URL}/health`);
        if (!active) return;
        const online = res.ok;
        setGatewayOnline(online);
        if (online) {
          await loadLiveOverview();
        } else {
          setUsingSampleData(true);
        }
      } catch {
        if (!active) return;
        setGatewayOnline(false);
        setUsingSampleData(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    check();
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
