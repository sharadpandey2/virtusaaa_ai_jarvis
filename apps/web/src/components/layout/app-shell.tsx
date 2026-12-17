"use client";

import { useState } from "react";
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

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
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
