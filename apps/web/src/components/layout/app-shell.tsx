"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getWorkspaceFromPathname,
  getWorkspaceRouteForRole,
  hasWorkspaceAccess,
  readStoredRole,
} from "@/lib/role-access";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({
  title,
  usingSampleData = true,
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
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const workspace = getWorkspaceFromPathname(pathname);
    if (!workspace) return;
    const role = readStoredRole();
    if (role && !hasWorkspaceAccess(role, workspace)) {
      router.replace(getWorkspaceRouteForRole(role));
    }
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
          usingSampleData={usingSampleData}
          gatewayOnline={gatewayOnline}
          openExceptionsCount={openExceptionsCount}
        />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
