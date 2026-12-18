"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  GitBranch,
  GitCompareArrows,
  Landmark,
  LayoutDashboard,
  TrendingUp,
  Wallet,
} from "lucide-react";

interface NavItem {
  href: Route;
  label: string;
  icon: typeof LayoutDashboard;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Control Plane",
    items: [
      { href: "/overview" as Route, label: "Overview", icon: LayoutDashboard },
      { href: "/treasury/cash-position" as Route, label: "Cash Position", icon: Wallet },
      { href: "/reconciliation/matching" as Route, label: "Reconciliation", icon: GitCompareArrows },
      { href: "/shared/exceptions" as Route, label: "Exceptions", icon: AlertTriangle },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { href: "/treasury/liquidity" as Route, label: "Liquidity Forecast", icon: TrendingUp },
      { href: "/risk/exposure" as Route, label: "Root Cause Analysis", icon: GitBranch },
      { href: "/shared/ai-copilot" as Route, label: "AI Intelligence", icon: BrainCircuit },
    ],
  },
  {
    title: "Operations & Audit",
    items: [
      { href: "/settlements/cutoffs" as Route, label: "Workflow Management", icon: Clock },
      { href: "/risk/audit" as Route, label: "Reports & Audit", icon: FileSpreadsheet },
    ],
  },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside
      className={`flex shrink-0 flex-col border-r border-sky-100/80 bg-white/70 text-slate-700 backdrop-blur-xl transition-all duration-150 ${
        collapsed ? "w-16" : "w-60"
      }`}
    >
      <div className="flex h-14 items-center justify-between border-b border-sky-100/80 px-3.5">
        <Link href={"/overview" as Route} className="flex items-center gap-2.5 overflow-hidden">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-pink-400 text-white shadow-lg shadow-sky-200">
            <Landmark className="h-4 w-4" />
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
                VIRTUS AI
              </p>
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500">
                Cash &amp; Liquidity
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-sky-600"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
            )}
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  title={collapsed ? label : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150 ${
                    active
                      ? "bg-gradient-to-r from-sky-500 to-pink-500 text-white shadow-md shadow-pink-200/60"
                      : "text-slate-600 hover:bg-sky-50/80 hover:text-sky-700"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-sky-100/80 p-3">
        <div
          className={`flex items-center gap-2 rounded-lg border border-sky-100 bg-sky-50/70 px-2.5 py-2 text-xs text-slate-600 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          {!collapsed && <span className="truncate">99.95% Uptime Target</span>}
        </div>
      </div>
    </aside>
  );
}
