import { NextResponse } from "next/server";
import { syncAlertCasesToReconciliationBreaks } from "@Cash-Liquidity/db/alert-bridge";
import { resolveWorkspaceActor } from "@/lib/workspace-actor";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await resolveWorkspaceActor({
    requiredRole: null,
    label: "alert cases",
  });
  if ("response" in access) return access.response;

  try {
    const cases = await syncAlertCasesToReconciliationBreaks();
    return NextResponse.json({ cases, count: cases.length });
  } catch (error) {
    return NextResponse.json(
      {
        cases: [],
        count: 0,
        error: error instanceof Error ? error.message : "Failed to load alert cases",
      },
      { status: 500 },
    );
  }
}
