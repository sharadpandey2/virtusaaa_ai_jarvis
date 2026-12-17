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

export function useTreasuryData() {
  const [gatewayOnline, setGatewayOnline] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [usingSampleData, setUsingSampleData] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const res = await fetch(`${env.NEXT_PUBLIC_SERVER_URL}/health`);
        if (!active) return;
        setGatewayOnline(res.ok);
        setUsingSampleData(true);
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

  const totals = computeOverviewTotals(
    SAMPLE_POSITIONS,
    SAMPLE_EXCEPTIONS,
    SAMPLE_FEEDS,
  );

  return {
    loading,
    gatewayOnline,
    usingSampleData,
    positions: SAMPLE_POSITIONS,
    exceptions: SAMPLE_EXCEPTIONS,
    intradaySeries: SAMPLE_INTRADAY_SERIES,
    cutoffs: SAMPLE_CUTOFFS,
    feeds: SAMPLE_FEEDS,
    totals,
  };
}
