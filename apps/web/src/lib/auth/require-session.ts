import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/server";
import {
  ROLE_STORAGE_KEY,
  SANDBOX_STORAGE_KEY,
  getLoginRouteForRole,
  isValidRole,
} from "@/lib/role-access";

/**
 * Server-side guard for protected web pages.
 * Sends signed-out users to their role login page.
 * Sandbox mode stays open so the dashboard preview still works.
 */
export async function requireWorkspaceSession(): Promise<void> {
  const cookieStore = await cookies();

  if (cookieStore.get(SANDBOX_STORAGE_KEY)?.value === "1") {
    return;
  }

  let hasSession = false;
  try {
    const { data: session, error } = await getAuth().getSession();
    hasSession = !error && Boolean(session?.user);
  } catch {
    hasSession = false;
  }

  if (hasSession) {
    return;
  }

  const cookieRole = cookieStore.get(ROLE_STORAGE_KEY)?.value;
  redirect(isValidRole(cookieRole) ? getLoginRouteForRole(cookieRole) : "/login");
}
