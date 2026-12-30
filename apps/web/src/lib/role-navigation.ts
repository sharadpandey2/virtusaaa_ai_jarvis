import type { Route } from "next";
import {
  Activity,
  AlertTriangle,
  Bell,
  BrainCircuit,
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
import type { TreasuryRoleId } from "./role-access";

export interface RoleNavItem {
  href: Route;
  label: string;
  icon: typeof LayoutDashboard;
}

export interface RoleNavGroup {
  title: string;
  items: RoleNavItem[];
}

export interface RoleSidebarConfig {
  workspaceLabel: string;
  groups: RoleNavGroup[];
}

const OVERVIEW_ITEM: RoleNavItem = {
  href: "/overview" as Route,
  label: "Overview",
  icon: LayoutDashboard,
};

const SHARED_GROUP: RoleNavGroup = {
  title: "Shared",
  items: [
    { href: "/shared/exceptions" as Route, label: "Exceptions", icon: AlertTriangle },
    { href: "/shared/ai-copilot" as Route, label: "AI Copilot", icon: BrainCircuit },
    { href: "/shared/notifications" as Route, label: "Notifications", icon: Bell },
  ],
};

export const ROLE_SIDEBAR_CONFIG: Record<TreasuryRoleId, RoleSidebarConfig> = {
  "liquidity-manager": {
    workspaceLabel: "Treasury Desk",
    groups: [
      {
        title: "Control Tower",
        items: [OVERVIEW_ITEM],
      },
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
      SHARED_GROUP,
    ],
  },
  "recon-analyst": {
    workspaceLabel: "Reconciliation Desk",
    groups: [
      {
        title: "Control Tower",
        items: [OVERVIEW_ITEM],
      },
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
      SHARED_GROUP,
    ],
  },
  "settlements-specialist": {
    workspaceLabel: "Settlements Desk",
    groups: [
      {
        title: "Control Tower",
        items: [OVERVIEW_ITEM],
      },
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
      SHARED_GROUP,
    ],
  },
  "risk-controller": {
    workspaceLabel: "Risk & Control Desk",
    groups: [
      {
        title: "Control Tower",
        items: [OVERVIEW_ITEM],
      },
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
      SHARED_GROUP,
    ],
  },
};

export function getRoleSidebarGroups(role: TreasuryRoleId): RoleNavGroup[] {
  return ROLE_SIDEBAR_CONFIG[role].groups;
}
