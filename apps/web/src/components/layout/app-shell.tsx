"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Loader from "@/components/loader";
import { useInitialDataLoading } from "@/hooks/use-workspace-state";
import {
  getRoleForWorkspace,
  getWorkspaceFromPathname,
  getWorkspaceRouteForRole,
  hasWorkspaceAccess,
  readStoredRole,
  type WorkspaceId,
} from "@/lib/role-access";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({
  title,
  gatewayOnline = false,
  openExceptionsCount = 0,
  searchQuery = "",
  onSearchChange,
  children,
}: {
  title: string;
  usingSampleData?: boolean;
  gatewayOnline?: boolean;
  openExceptionsCount?: number;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const dataLoading = useInitialDataLoading();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const workspace = getWorkspaceFromPathname(pathname);
    if (!workspace) return;
    let cancelled = false;

    const fallbackCheck = () => {
      const role = readStoredRole();
      if (role && !hasWorkspaceAccess(role, workspace)) {
        router.replace(getWorkspaceRouteForRole(role));
      }
    };

    const checkAccess = async () => {
      try {
        const response = await fetch("/api/workspace-access", {
          cache: "no-store",
        });
        if (!response.ok) {
          if (!cancelled) fallbackCheck();
          return;
        }
        const data = (await response.json()) as {
          sandbox?: boolean;
          isAdmin?: boolean;
          workspaces?: string[];
        };
        if (cancelled) return;
        if (
          data.sandbox ||
          data.isAdmin ||
          (Array.isArray(data.workspaces) && data.workspaces.includes(workspace))
        ) {
          return;
        }
        const nextWorkspace = data.workspaces?.[0] as WorkspaceId | undefined;
        if (nextWorkspace) {
          router.replace(
            getWorkspaceRouteForRole(getRoleForWorkspace(nextWorkspace)),
          );
        } else {
          router.replace("/login");
        }
      } catch {
        if (!cancelled) fallbackCheck();
      }
    };

    void checkAccess();
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  return (
    <div className="relative isolate flex min-h-screen bg-gradient-to-b from-sky-50 via-white to-pink-50 text-slate-900">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[860px] -translate-x-1/2 rounded-full bg-sky-300/35 blur-[140px]" />
        <div className="absolute top-1/2 -right-40 h-[420px] w-[420px] rounded-full bg-pink-300/35 blur-[120px]" />
        <div className="absolute -bottom-40 -left-40 h-[420px] w-[420px] rounded-full bg-sky-200/45 blur-[120px]" />
      </div>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={title}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange ?? (() => {})}
          gatewayOnline={gatewayOnline}
          openExceptionsCount={openExceptionsCount}
        />
        <main className="flex-1 p-6">
          {dataLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader />
                <span>Loading data from the database…</span>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
