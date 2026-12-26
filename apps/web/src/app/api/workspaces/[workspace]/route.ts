import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { getAuth } from "@/lib/auth/server";
import {
  ROLE_STORAGE_KEY,
  SANDBOX_STORAGE_KEY,
  isValidRole,
  resolveRoleFromEmail,
  type TreasuryRoleId,
} from "@/lib/role-access";
import { isWorkspaceKey, type WorkspaceKey } from "@/lib/workspace-model";
import {
  WorkspaceActionError,
  readWorkspaceState,
  runWorkspaceAction,
  type WorkspaceActor,
} from "@/lib/workspace-actions";

const REQUIRED_ROLE: Record<WorkspaceKey, TreasuryRoleId | null> = {
  settlements: "settlements-specialist",
  risk: "risk-controller",
  liquidity: "liquidity-manager",
  reconciliation: "recon-analyst",
  shared: null,
};

const DEMO_EMAILS: Record<TreasuryRoleId, string> = {
  "liquidity-manager": "demo.liquidity@example.com",
  "recon-analyst": "demo.recon@example.com",
  "settlements-specialist": "demo.settle@example.com",
  "risk-controller": "demo.risk@example.com",
};

const APPROVER_PREFIX: Record<TreasuryRoleId, string> = {
  "liquidity-manager": "APR-LIQ",
  "recon-analyst": "APR-REC",
  "settlements-specialist": "APR-OPS",
  "risk-controller": "APR-RISK",
};

const KNOWN_APPROVER_IDS: Record<string, string> = {
  "demo.liquidity@example.com": "APR-LIQ-001",
  "demo.recon@example.com": "APR-REC-001",
  "demo.settle@example.com": "APR-OPS-011",
  "demo.risk@example.com": "APR-RISK-004",
};

const actionEnvelope = z.object({
  action: z.string().min(1),
  payload: z.record(z.string(), z.unknown()).optional().default({}),
});

type RouteContext = { params: Promise<{ workspace: string }> };

interface SessionUser {
  id?: string;
  email?: string | null;
  name?: string | null;
  role?: unknown;
}

function buildActor(
  role: TreasuryRoleId,
  email: string,
  name?: string | null,
): WorkspaceActor {
  const normalizedEmail = email.trim().toLowerCase();
  const approverId =
    KNOWN_APPROVER_IDS[normalizedEmail] ??
    `${APPROVER_PREFIX[role]}-${createHash("sha256")
      .update(normalizedEmail)
      .digest("hex")
      .slice(0, 4)
      .toUpperCase()}`;
  const label = name?.trim() || normalizedEmail;
  return {
    id: normalizedEmail,
    email: normalizedEmail,
    label,
    role,
    approverId,
  };
}

async function resolveActor(
  workspace: WorkspaceKey,
): Promise<{ actor: WorkspaceActor } | { response: NextResponse }> {
  const cookieStore = await cookies();
  const requiredRole = REQUIRED_ROLE[workspace];

  if (cookieStore.get(SANDBOX_STORAGE_KEY)?.value === "1") {
    const cookieRole = cookieStore.get(ROLE_STORAGE_KEY)?.value;
    if (!isValidRole(cookieRole)) {
      return {
        response: NextResponse.json(
          {
            error: `Sandbox role '${cookieRole ?? "none"}' cannot access the ${workspace} workspace. Select a role first.`,
          },
          { status: 403 },
        ),
      };
    }
    if (requiredRole && cookieRole !== requiredRole) {
      return {
        response: NextResponse.json(
          {
            error: `Sandbox role '${cookieRole}' cannot access the ${workspace} workspace. The ${requiredRole} role is required.`,
          },
          { status: 403 },
        ),
      };
    }
    const demoEmail = DEMO_EMAILS[cookieRole];
    return { actor: buildActor(cookieRole, demoEmail, demoEmail) };
  }

  let user: SessionUser | null = null;
  try {
    const { data: session, error } = await getAuth().getSession();
    if (!error && session?.user) {
      user = session.user as SessionUser;
    }
  } catch {
    user = null;
  }

  if (!user || !user.email) {
    return {
      response: NextResponse.json(
        { error: "Sign in with a role account to use the workspace API." },
        { status: 401 },
      ),
    };
  }

  const sessionRole =
    typeof user.role === "string" && isValidRole(user.role)
      ? user.role
      : resolveRoleFromEmail(user.email);

  if (requiredRole && sessionRole !== requiredRole) {
    return {
      response: NextResponse.json(
        {
          error: `Role '${sessionRole}' cannot access the ${workspace} workspace API. The ${requiredRole} role is required.`,
        },
        { status: 403 },
      ),
    };
  }

  return { actor: buildActor(sessionRole, user.email, user.name) };
}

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

  const access = await resolveActor(workspace);
  if ("response" in access) return access.response;

  try {
    const snapshot = await readWorkspaceState(workspace);
    const etag = `"${snapshot.updatedAt}"`;
    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: { ETag: etag, "Cache-Control": "no-store" },
      });
    }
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

  const access = await resolveActor(workspace);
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
