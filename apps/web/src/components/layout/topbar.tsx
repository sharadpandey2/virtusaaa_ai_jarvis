"use client";

import { Bell, Search } from "lucide-react";
import UserMenu from "@/components/user-menu";

export function Topbar({
  title,
  searchQuery,
  onSearchChange,
  usingSampleData,
  gatewayOnline,
  openExceptionsCount,
}: {
  title: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  usingSampleData: boolean;
  gatewayOnline: boolean;
  openExceptionsCount: number;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-sky-100/80 bg-white/70 px-6 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <h1 className="text-base font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {usingSampleData && (
          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
            Sample data
          </span>
        )}
        <span
          className={`hidden items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${
            gatewayOnline
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-sky-100 bg-white/70 text-slate-600"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              gatewayOnline ? "bg-emerald-500" : "bg-slate-400"
            }`}
          />
          {gatewayOnline ? "Gateway Connected" : "Gateway Offline"}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search accounts, breaks, counterparties..."
            aria-label="Global search"
            className="h-8 w-64 rounded-lg border border-sky-100 bg-sky-50/60 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:outline-none"
          />
        </div>

        <span className="hidden font-mono text-xs tabular-nums text-slate-500 lg:inline">
          17 Dec 2026 • 14:22 UTC
        </span>

        <button
          type="button"
          aria-label="Open alerts"
          className="relative rounded-lg border border-sky-100 bg-white/80 p-1.5 text-slate-600 transition-colors hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
        >
          <Bell className="h-4 w-4" />
          {openExceptionsCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-sky-500 to-pink-500 px-1 font-mono text-[10px] font-semibold text-white">
              {openExceptionsCount}
            </span>
          )}
        </button>

        <UserMenu />
      </div>
    </header>
  );
}
