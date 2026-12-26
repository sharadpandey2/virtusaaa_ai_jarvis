import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { readTreasuryOverview } from "@Cash-Liquidity/db/treasury-overview";
import { getAuth } from "@/lib/auth/server";
import {
  ROLE_STORAGE_KEY,
  SANDBOX_STORAGE_KEY,
  isValidRole,
} from "@/lib/role-access";
import {
  SAMPLE_FEEDS,
  SAMPLE_INTRADAY_SERIES,
  SAMPLE_POSITIONS,
} from "@/lib/treasury-data";
import { readWorkspaceState } from "@/lib/workspace-actions";
import type { SharedState, SettlementsState } from "@/lib/workspace-model";
import type {
  CurrencyPosition,
  CutoffWindow,
  DataFeedHealth,
  IntradayPoint,
  SeverityLevel,
  TreasuryException,
} from "@/types/treasury";

export const dynamic = "force-dynamic";

function railSlug(rail: string): string {
  return rail
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cutoffStatus(minutesRemaining: number): SeverityLevel {
  if (minutesRemaining <= 30) return "critical";
  if (minutesRemaining <= 60) return "warning";
  return "healthy";
}

function deriveCutoffs(queue: SettlementsState["queue"]): CutoffWindow[] {
  const byRail = new Map<string, SettlementsState["queue"]>();
  for (const item of queue) {
    const list = byRail.get(item.rail) ?? [];
    list.push(item);
    byRail.set(item.rail, list);
  }

  const cutoffs: CutoffWindow[] = [];
  for (const [rail, items] of byRail) {
    const pendingAmount = items.reduce((sum, item) => sum + item.amount, 0);
    const next = items.reduce((soonest, item) =>
      item.slaMinutes < soonest.slaMinutes ? item : soonest,
    );
    cutoffs.push({
      id: `cut-${railSlug(rail)}`,
      rail,
      currency: next.currency,
      cutoffUtc: next.cutoffUtc,
      minutesRemaining: next.slaMinutes,
      pendingAmount,
      status: cutoffStatus(next.slaMinutes),
    });
  }

  return cutoffs.sort((a, b) => a.minutesRemaining - b.minutesRemaining);
}

interface SessionUser {
  email?: string | null;
}

async function isAuthorised(): Promise<boolean> {
  const cookieStore = await cookies();
  if (cookieStore.get(SANDBOX_STORAGE_KEY)?.value === "1") {
    return isValidRole(cookieStore.get(ROLE_STORAGE_KEY)?.value);
  }
  try {
    const { data: session, error } = await getAuth().getSession();
    if (!error && session?.user) {
      const user = session.user as SessionUser;
      return Boolean(user.email);
    }
  } catch {
    return false;
  }
  return false;
}

export async function GET() {
  if (!(await isAuthorised())) {
    return NextResponse.json(
      { error: "Sign in with a role account to load live treasury data." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const [overview, shared, settlements] = await Promise.all([
      readTreasuryOverview({
        positions: SAMPLE_POSITIONS,
        intradaySeries: SAMPLE_INTRADAY_SERIES,
        feeds: SAMPLE_FEEDS,
      }),
      readWorkspaceState("shared"),
      readWorkspaceState("settlements"),
    ]);

    const exceptions = (shared.state as SharedState).exceptions ?? [];
    const cutoffs = deriveCutoffs((settlements.state as SettlementsState).queue ?? []);

    return NextResponse.json(
      {
        source: "database",
        generatedAt: new Date().toISOString(),
        positions: overview.positions as CurrencyPosition[],
        exceptions: exceptions as TreasuryException[],
        intradaySeries: overview.intradaySeries as IntradayPoint[],
        cutoffs,
        feeds: overview.feeds as DataFeedHealth[],
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[treasury/overview] database error", error);
    return NextResponse.json(
      { error: "Could not load live treasury data from the shared store." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
