import type { Route } from "next";

export type TreasuryRoleId =
  | "liquidity-manager"
  | "recon-analyst"
  | "settlements-specialist"
  | "risk-controller";

export type WorkspaceId =
  | "liquidity"
  | "reconciliation"
  | "settlements"
  | "risk";

export interface RoleDefinition {
  id: TreasuryRoleId;
  label: string;
  shortLabel: string;
  department: string;
  workspace: WorkspaceId;
  workspaceTitle: string;
  entryPoint: string;
  description: string;
  keyChallenges: string[];
  permissions: string[];
  badgeColor: string;
}

export const TREASURY_ROLES: Record<TreasuryRoleId, RoleDefinition> = {
  "liquidity-manager": {
    id: "liquidity-manager",
    label: "Intraday Liquidity Manager",
    shortLabel: "Liquidity Manager",
    department: "Treasury Front Office",
    workspace: "liquidity",
    workspaceTitle: "Intraday Cash & Liquidity Desk",
    entryPoint: "Nostro Buffers, Shortfall Forecasts & Repo Drawdowns",
    description:
      "Manages real-time cash balances across accounts, optimizes funding, avoids overdrafts, and ensures BCBS 248 compliance.",
    keyChallenges: [
      "No real-time cash visibility",
      "Unpredictable intraday cash flows",
      "Risk of costly overdraft",
    ],
    permissions: [
      "liquidity:positions:read",
      "liquidity:forecast:run",
      "copilot:briefing:read",
      "repo:drawdown:approve",
    ],
    badgeColor: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  },
  "recon-analyst": {
    id: "recon-analyst",
    label: "Nostro Reconciliation Analyst",
    shortLabel: "Recon Analyst",
    department: "Treasury Middle Office",
    workspace: "reconciliation",
    workspaceTitle: "Cash & Nostro Reconciliation Queue",
    entryPoint: "SWIFT MT / ISO 20022 Ingestion & Break Resolution",
    description:
      "Identifies, investigates, and resolves cash breaks between internal ledgers and bank statements.",
    keyChallenges: [
      "High volume of alerts",
      "Manual cross-system data matching",
      "Slow root-cause analysis",
    ],
    permissions: [
      "ingestion:streams:read",
      "matching:breaks:resolve",
      "transactions:normalized:read",
    ],
    badgeColor: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  },
  "settlements-specialist": {
    id: "settlements-specialist",
    label: "Treasury Operations Specialist",
    shortLabel: "Treasury Ops",
    department: "Middle / Back Office",
    workspace: "settlements",
    workspaceTitle: "Corridor Sweeps & Settlements",
    entryPoint: "Corridor Rebalancing, Cutoff Tracking & Release Queue",
    description:
      "Monitors trade and payment settlements, and ensures execution before market cut-off times.",
    keyChallenges: [
      "Settlement failures",
      "Downstream cash shortfalls",
      "Tight market cut-off deadlines",
    ],
    permissions: [
      "settlements:release:execute",
      "corridor:sweep:initiate",
      "matching:results:read",
    ],
    badgeColor: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  "risk-controller": {
    id: "risk-controller",
    label: "Risk Controller",
    shortLabel: "Risk Controller",
    department: "Risk Office",
    workspace: "risk",
    workspaceTitle: "Anomaly, Graph & BCBS 248 Control",
    entryPoint: "ML Anomaly Triage, Root-Cause Graph & Audit Trail",
    description:
      "Oversees enterprise liquidity risk, capital adequacy, regulatory reporting, and operational risk.",
    keyChallenges: [
      "Fragmented audit trails",
      "Lack of predictive risk indicators",
      "Complex regulatory compliance reporting",
    ],
    permissions: [
      "anomaly:alerts:triage",
      "graph:correlation:read",
      "cases:escalate:write",
      "audit:trail:verify",
    ],
    badgeColor: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  },
};

export const ROLE_LIST: RoleDefinition[] = Object.values(TREASURY_ROLES);

export const ROLE_STORAGE_KEY = "cash_liquidity_active_role";
export const SANDBOX_STORAGE_KEY = "cash_liquidity_sandbox_mode";

export function isValidRole(value: string | null | undefined): value is TreasuryRoleId {
  return Boolean(value && value in TREASURY_ROLES);
}

export function resolveRoleFromEmail(email: string): TreasuryRoleId {
  const normalized = email.toLowerCase();
  if (normalized.includes("recon")) return "recon-analyst";
  if (normalized.includes("settle")) return "settlements-specialist";
  if (normalized.includes("risk") || normalized.includes("audit")) return "risk-controller";
  return "liquidity-manager";
}

export function getLoginRouteForRole(role: TreasuryRoleId): Route {
  const routes: Record<TreasuryRoleId, Route> = {
    "liquidity-manager": "/login/liquidity-manager" as Route,
    "recon-analyst": "/login/recon-analyst" as Route,
    "settlements-specialist": "/login/settlements-specialist" as Route,
    "risk-controller": "/login/risk-controller" as Route,
  };
  return routes[role];
}

export function getWorkspaceRouteForRole(
  role: TreasuryRoleId,
  _sandbox = false,
): Route {
  const routes: Record<TreasuryRoleId, Route> = {
    "liquidity-manager": "/treasury/dashboard" as Route,
    "recon-analyst": "/reconciliation/dashboard" as Route,
    "settlements-specialist": "/settlements/dashboard" as Route,
    "risk-controller": "/risk/dashboard" as Route,
  };
  return routes[role];
}

export function hasWorkspaceAccess(
  role: TreasuryRoleId,
  workspace: string | null | undefined,
): boolean {
  if (!workspace) return true;
  return TREASURY_ROLES[role].workspace === workspace;
}

export function getWorkspaceFromPathname(pathname: string): WorkspaceId | null {
  const first = pathname.split("/")[1];
  if (first === "treasury") return "liquidity";
  if (first === "reconciliation") return "reconciliation";
  if (first === "settlements") return "settlements";
  if (first === "risk") return "risk";
  return null;
}

export function getRoleForWorkspace(workspace: WorkspaceId): TreasuryRoleId {
  const routes: Record<WorkspaceId, TreasuryRoleId> = {
    liquidity: "liquidity-manager",
    reconciliation: "recon-analyst",
    settlements: "settlements-specialist",
    risk: "risk-controller",
  };
  return routes[workspace];
}

export function readStoredRole(): TreasuryRoleId | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(ROLE_STORAGE_KEY);
  if (isValidRole(stored)) return stored;
  const cookie = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${ROLE_STORAGE_KEY}=`))
    ?.split("=")[1];
  return isValidRole(cookie) ? cookie : null;
}

export function persistSelectedRole(role: TreasuryRoleId): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  document.cookie = `${ROLE_STORAGE_KEY}=${role}; path=/; max-age=86400; samesite=lax`;
}

export function setSandboxMode(enabled: boolean): void {
  if (typeof window === "undefined") return;
  if (enabled) {
    window.localStorage.setItem(SANDBOX_STORAGE_KEY, "1");
    document.cookie = `${SANDBOX_STORAGE_KEY}=1; path=/; max-age=86400; samesite=lax`;
  } else {
    window.localStorage.removeItem(SANDBOX_STORAGE_KEY);
    document.cookie = `${SANDBOX_STORAGE_KEY}=; path=/; max-age=0; samesite=lax`;
  }
  window.dispatchEvent(new CustomEvent("cash-liquidity-sandbox-change", { detail: enabled }));
}

export function readSandboxMode(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(SANDBOX_STORAGE_KEY) === "1";
}
