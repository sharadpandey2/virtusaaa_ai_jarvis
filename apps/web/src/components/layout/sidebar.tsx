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
      { href: "/", label: "Overview", icon: LayoutDashboard },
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
      className={`flex shrink-0 flex-col border-r border-slate-800/80 bg-[#0F172A] text-slate-200 transition-all duration-150 ${
        collapsed ? "w-16" : "w-60"
      }`}
    >
      <div className="flex h-14 items-center justify-between border-b border-slate-800/80 px-3.5">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
            <Landmark className="h-4 w-4" />
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-white">
                VIRTUS AI
              </p>
              <p className="truncate text-[11px] text-slate-400">
                Treasury Control
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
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
              <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {group.title}
              </p>
            )}
            {group.items.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  title={collapsed ? label : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150 ${
                    active
                      ? "bg-[#4F46E5] text-white shadow-xs"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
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

      <div className="border-t border-slate-800/80 p-3">
        <div
          className={`flex items-center gap-2 rounded-lg bg-slate-900/80 px-2.5 py-2 text-xs text-slate-400 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          {!collapsed && <span className="truncate">99.95% Uptime Target</span>}
        </div>
      </div>
    </aside>
  );
}
