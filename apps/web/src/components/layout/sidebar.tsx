"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import {
  Activity,
  AlertTriangle,
  Bell,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  FileSearch,
  FileSpreadsheet,
  GitBranch,
  GitCompareArrows,
  Landmark,
  LayoutDashboard,
  Repeat,
  SearchCode,
  Send,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  TREASURY_ROLES,
  getRoleForWorkspace,
  getWorkspaceFromPathname,
  getWorkspaceRouteForRole,
  readStoredRole,
  type TreasuryRoleId,
} from "@/lib/role-access";

interface NavItem {
  href: Route;
  label: string;
  icon: typeof LayoutDashboard;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const ROLE_NAV: Record<TreasuryRoleId, NavGroup[]> = {
  "liquidity-manager": [
    {
      title: "Treasury Desk",
      items: [
        { href: "/treasury/dashboard" as Route, label: "Dashboard", icon: LayoutDashboard },
        { href: "/treasury/cash-position" as Route, label: "Cash & Position Ladder", icon: Wallet },
        { href: "/treasury/liquidity" as Route, label: "Forecast & Stress Test", icon: TrendingUp },
        { href: "/treasury/bcbs248" as Route, label: "BCBS 248", icon: FileCheck2 },
        { href: "/treasury/funding" as Route, label: "Funding & Approvals", icon: Landmark },
        { href: "/treasury/anomalies" as Route, label: "Anomaly Alerts", icon: AlertTriangle },
      ],
    },
    {
      title: "Shared",
      items: [
        { href: "/shared/ai-copilot" as Route, label: "AI Copilot", icon: BrainCircuit },
        { href: "/shared/notifications" as Route, label: "Notifications", icon: Bell },
      ],
    },
  ],
  "recon-analyst": [
    {
      title: "Reconciliation Desk",
      items: [
        { href: "/reconciliation/dashboard" as Route, label: "Dashboard", icon: LayoutDashboard },
        { href: "/reconciliation/investigations" as Route, label: "Break Queue", icon: SearchCode },
        { href: "/reconciliation/matching" as Route, label: "Matching & Resolution", icon: GitCompareArrows },
        { href: "/reconciliation/threading" as Route, label: "Event Threading", icon: GitBranch },
        { href: "/reconciliation/copilot" as Route, label: "Copilot & Escalation", icon: BrainCircuit },
        { href: "/reconciliation/feedback" as Route, label: "Feedback & Outcomes", icon: FileCheck2 },
      ],
    },
    {
      title: "Shared",
      items: [
        { href: "/shared/exceptions" as Route, label: "Exceptions", icon: AlertTriangle },
        { href: "/shared/ai-copilot" as Route, label: "AI Copilot", icon: BrainCircuit },
        { href: "/shared/notifications" as Route, label: "Notifications", icon: Bell },
      ],
    },
  ],
  "settlements-specialist": [
    {
      title: "Settlements Desk",
      items: [
        { href: "/settlements/dashboard" as Route, label: "Dashboard", icon: LayoutDashboard },
        { href: "/settlements/cutoff-queue" as Route, label: "Cut-off & Queue", icon: Clock },
        { href: "/settlements/upstream-failures" as Route, label: "Upstream Failures", icon: AlertTriangle },
        { href: "/settlements/payments" as Route, label: "Payments", icon: Send },
        { href: "/settlements/cutoffs" as Route, label: "Workflow Queue", icon: GitCompareArrows },
      ],
    },
    {
      title: "Triage & Resolution",
      items: [
        { href: "/settlements/disposition" as Route, label: "Disposition & Routing", icon: GitBranch },
        { href: "/settlements/remediation" as Route, label: "Remediation & Approvals", icon: ShieldCheck },
        { href: "/settlements/evidence" as Route, label: "Evidence & Audit", icon: FileSearch },
        { href: "/settlements/patterns" as Route, label: "Pattern Feedback", icon: Repeat },
      ],
    },
    {
      title: "Shared",
      items: [
        { href: "/shared/ai-copilot" as Route, label: "AI Copilot", icon: BrainCircuit },
        { href: "/shared/notifications" as Route, label: "Notifications", icon: Bell },
      ],
    },
  ],
  "risk-controller": [
    {
      title: "Risk & Control",
      items: [
        { href: "/risk/dashboard" as Route, label: "Dashboard", icon: LayoutDashboard },
        { href: "/risk/exposure" as Route, label: "Exposure & Root Cause", icon: GitBranch },
        { href: "/risk/compliance" as Route, label: "Compliance", icon: FileCheck2 },
        { href: "/risk/audit" as Route, label: "Audit Trail", icon: FileSpreadsheet },
      ],
    },
    {
      title: "Governance",
      items: [
        { href: "/risk/governance" as Route, label: "Policy & Limits", icon: ShieldCheck },
        { href: "/risk/model-risk" as Route, label: "Model Risk & Drift", icon: TrendingUp },
        { href: "/risk/reporting" as Route, label: "BCBS 248 Reporting", icon: FileSpreadsheet },
        { href: "/risk/stress-testing" as Route, label: "Stress Testing", icon: Activity },
      ],
    },
    {
      title: "Oversight",
      items: [
        { href: "/risk/audit-review" as Route, label: "SoD & Audit Review", icon: FileSearch },
        { href: "/risk/escalations" as Route, label: "Escalation & Sign-Off", icon: AlertTriangle },
      ],
    },
    {
      title: "Shared",
      items: [
        { href: "/shared/exceptions" as Route, label: "Exceptions", icon: AlertTriangle },
        { href: "/shared/ai-copilot" as Route, label: "AI Copilot", icon: BrainCircuit },
        { href: "/shared/notifications" as Route, label: "Notifications", icon: Bell },
      ],
    },
  ],
};

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const pathname = usePathname();
  const [storedRole, setStoredRole] = useState<TreasuryRoleId>("liquidity-manager");

  useEffect(() => {
    const stored = readStoredRole();
    if (stored) setStoredRole(stored);
  }, [pathname]);

  const workspace = getWorkspaceFromPathname(pathname);
  const activeRole = workspace ? getRoleForWorkspace(workspace) : storedRole;
  const roleDef = TREASURY_ROLES[activeRole];
  const navGroups = ROLE_NAV[activeRole];
  const homeRoute = getWorkspaceRouteForRole(activeRole);

  return (
    <aside
      className={`flex shrink-0 flex-col border-r border-sky-100/80 bg-white/70 text-slate-700 backdrop-blur-xl transition-all duration-150 ${
        collapsed ? "w-16" : "w-60"
      }`}
    >
      <div className="flex h-14 items-center justify-between border-b border-sky-100/80 px-3.5">
        <Link href={homeRoute} className="flex items-center gap-2.5 overflow-hidden">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-pink-400 text-white shadow-lg shadow-sky-200">
            <Landmark className="h-4 w-4" />
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
                VIRTUS AI
              </p>
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500">
                {roleDef.shortLabel}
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
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
            )}
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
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
          {!collapsed && <span className="truncate">{roleDef.workspaceTitle}</span>}
        </div>
      </div>
    </aside>
  );
}
