import type { Route } from "next";
import {
  AlertTriangle,
  BrainCircuit,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  GitBranch,
  GitCompareArrows,
  Landmark,
  LayoutDashboard,
  SearchCode,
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

export const ROLE_SIDEBAR_CONFIG: Record<TreasuryRoleId, RoleSidebarConfig> = {
  "liquidity-manager": {
    workspaceLabel: "Treasury Desk",
    groups: [
      {
        title: "Control Tower",
        items: [OVERVIEW_ITEM],
      },
      {
        title: "Liquidity Desk",
        items: [
          {
            href: "/treasury/dashboard" as Route,
            label: "Workspace Home",
            icon: LayoutDashboard,
          },
          {
            href: "/treasury/cash-position" as Route,
            label: "Cash & Position Ladder",
            icon: Wallet,
          },
          {
            href: "/treasury/liquidity" as Route,
            label: "Forecast & Stress Test",
            icon: TrendingUp,
          },
          {
            href: "/treasury/bcbs248" as Route,
            label: "BCBS 248",
            icon: FileCheck2,
          },
          {
            href: "/treasury/funding" as Route,
            label: "Funding & Approvals",
            icon: Landmark,
          },
          {
            href: "/treasury/anomalies" as Route,
            label: "Anomaly Alerts",
            icon: AlertTriangle,
          },
        ],
      },
      {
        title: "Alerts & Intelligence",
        items: [
          {
            href: "/shared/exceptions" as Route,
            label: "Liquidity Exceptions",
            icon: AlertTriangle,
          },
          {
            href: "/shared/ai-copilot" as Route,
            label: "Liquidity Co-Pilot",
            icon: BrainCircuit,
          },
        ],
      },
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
          {
            href: "/reconciliation/dashboard" as Route,
            label: "Workspace Home",
            icon: LayoutDashboard,
          },
          {
            href: "/reconciliation/investigations" as Route,
            label: "Break Queue",
            icon: SearchCode,
          },
          {
            href: "/reconciliation/matching" as Route,
            label: "Matching & Resolution",
            icon: GitCompareArrows,
          },
          {
            href: "/reconciliation/threading" as Route,
            label: "Event Threading",
            icon: GitBranch,
          },
          {
            href: "/reconciliation/copilot" as Route,
            label: "Copilot & Escalation",
            icon: BrainCircuit,
          },
          {
            href: "/reconciliation/feedback" as Route,
            label: "Feedback & Outcomes",
            icon: FileCheck2,
          },
        ],
      },
      {
        title: "Break Resolution",
        items: [
          {
            href: "/shared/exceptions" as Route,
            label: "Cash Break Queue",
            icon: AlertTriangle,
          },
          {
            href: "/shared/ai-copilot" as Route,
            label: "Investigation Co-Pilot",
            icon: BrainCircuit,
          },
        ],
      },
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
          {
            href: "/settlements/dashboard" as Route,
            label: "Workspace Home",
            icon: LayoutDashboard,
          },
          {
            href: "/settlements/cutoffs" as Route,
            label: "Cut-offs & Workflow",
            icon: Clock,
          },
        ],
      },
      {
        title: "Settlement Action",
        items: [
          {
            href: "/shared/exceptions" as Route,
            label: "Cut-off Exceptions",
            icon: AlertTriangle,
          },
          {
            href: "/shared/ai-copilot" as Route,
            label: "Settlement Co-Pilot",
            icon: BrainCircuit,
          },
        ],
      },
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
          {
            href: "/risk/dashboard" as Route,
            label: "Workspace Home",
            icon: LayoutDashboard,
          },
          {
            href: "/risk/exposure" as Route,
            label: "Root-Cause Graph",
            icon: GitBranch,
          },
          {
            href: "/risk/audit" as Route,
            label: "Reports & Audit",
            icon: FileSpreadsheet,
          },
        ],
      },
      {
        title: "Oversight & Models",
        items: [
          {
            href: "/shared/exceptions" as Route,
            label: "Anomaly Queue",
            icon: AlertTriangle,
          },
          {
            href: "/shared/ai-copilot" as Route,
            label: "Model Review Co-Pilot",
            icon: BrainCircuit,
          },
        ],
      },
    ],
  },
};

export function getRoleSidebarGroups(role: TreasuryRoleId): RoleNavGroup[] {
  return ROLE_SIDEBAR_CONFIG[role].groups;
}
