import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidRole } from "@/lib/role-access";
import { resolveWorkspaceActor } from "@/lib/workspace-actor";
import { isWorkspaceKey, type WorkspaceKey } from "@/lib/workspace-model";
import {
  WorkspaceActionError,
  readWorkspaceState,
  runWorkspaceAction,
} from "@/lib/workspace-actions";

const REQUIRED_ROLE: Record<WorkspaceKey, import("@/lib/role-access").TreasuryRoleId | null> = {
  settlements: "settlements-specialist",
  risk: "risk-controller",
  liquidity: "liquidity-manager",
  reconciliation: "recon-analyst",
  shared: null,
};

const actionEnvelope = z.object({
  action: z.string().min(1),
  payload: z.record(z.string(), z.unknown()).optional().default({}),
});

type RouteContext = { params: Promise<{ workspace: string }> };

function workspaceFromParam(value: string): WorkspaceKey | null {
  return isWorkspaceKey(value) ? value : null;
}

function databaseErrorResponse(error: unknown): NextResponse {
  console.error("[workspaces] database error", error);
  const message =
    error instanceof Error && error.message.includes("DATABASE_URL")
      ? "The shared database is not configured. Add DATABASE_URL to .env.local."
      : "Could not reach the shared workspace store. Try again.";
  return NextResponse.json({ error: message }, { status: 503 });
}

export async function GET(request: Request, context: RouteContext) {
  const { workspace: rawWorkspace } = await context.params;
  const workspace = workspaceFromParam(rawWorkspace);
  if (!workspace) {
    return NextResponse.json({ error: "Unknown workspace" }, { status: 404 });
  }

  const access = await resolveWorkspaceActor({
    requiredRole: REQUIRED_ROLE[workspace],
    label: `${workspace} workspace`,
  });
  if ("response" in access) return access.response;

  try {
    const snapshot = await readWorkspaceState(workspace);
    const etag = `"${snapshot.updatedAt}"`;
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store", ETag: etag },
    });
  } catch (error) {
    return databaseErrorResponse(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  const { workspace: rawWorkspace } = await context.params;
  const workspace = workspaceFromParam(rawWorkspace);
  if (!workspace) {
    return NextResponse.json({ error: "Unknown workspace" }, { status: 404 });
  }

  const access = await resolveWorkspaceActor({
    requiredRole: REQUIRED_ROLE[workspace],
    label: `${workspace} workspace`,
  });
  if ("response" in access) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = actionEnvelope.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request body" },
      { status: 400 },
    );
  }

  try {
    const snapshot = await runWorkspaceAction(
      workspace,
      parsed.data.action,
      parsed.data.payload,
      access.actor,
    );
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof WorkspaceActionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return databaseErrorResponse(error);
  }
}
