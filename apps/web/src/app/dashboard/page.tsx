import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  ROLE_STORAGE_KEY,
  SANDBOX_STORAGE_KEY,
  TREASURY_ROLES,
  getWorkspaceRouteForRole,
  hasWorkspaceAccess,
  isValidRole,
  resolveRoleFromEmail,
} from "@/lib/role-access";
import Dashboard from "./dashboard";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ workspace?: string; sandbox?: string }>;
}) {
  const { workspace, sandbox } = await searchParams;
  const cookieStore = await cookies();
  const isSandbox =
    sandbox === "1" || cookieStore.get(SANDBOX_STORAGE_KEY)?.value === "1";

  let sessionUser: { name: string | null; email: string } | null = null;

  if (!isSandbox) {
    try {
      const session = await authClient.getSession({
        fetchOptions: {
          headers: await headers(),
          throw: true,
        },
      });
      if (session?.user) {
        sessionUser = {
          name: session.user.name,
          email: session.user.email,
        };
      }
    } catch {
      sessionUser = null;
    }

    if (!sessionUser) {
      redirect("/login");
    }
  }

  const cookieRole = cookieStore.get(ROLE_STORAGE_KEY)?.value;
  const activeRole = isValidRole(cookieRole)
    ? cookieRole
    : sessionUser
      ? resolveRoleFromEmail(sessionUser.email)
      : "liquidity-manager";

  if (workspace && !hasWorkspaceAccess(activeRole, workspace)) {
    redirect(getWorkspaceRouteForRole(activeRole, isSandbox));
  }

  const roleDef = TREASURY_ROLES[activeRole];

  return (
    <Dashboard
      user={
        sessionUser ?? {
          name: "Sandbox Operator",
          email: "sandbox@treasury.local",
        }
      }
      role={roleDef}
      isSandbox={isSandbox}
    />
  );
}
