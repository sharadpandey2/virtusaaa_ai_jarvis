import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ROLE_SIDEBAR_CONFIG,
  getRoleSidebarGroups,
} from "@/lib/role-navigation";
import { ROLE_LIST, type TreasuryRoleId } from "@/lib/role-access";

const WEB_ROOT = fileURLToPath(new URL("../../", import.meta.url));

const WORKSPACE_PREFIX: Record<TreasuryRoleId, string> = {
  "liquidity-manager": "/treasury/",
  "recon-analyst": "/reconciliation/",
  "settlements-specialist": "/settlements/",
  "risk-controller": "/risk/",
};

const EXPECTED_WORKSPACE_ROUTES: Record<TreasuryRoleId, string[]> = {
  "liquidity-manager": [
    "/treasury/dashboard",
    "/treasury/cash-position",
    "/treasury/liquidity",
    "/treasury/bcbs248",
    "/treasury/funding",
    "/treasury/anomalies",
  ],
  "recon-analyst": [
    "/reconciliation/dashboard",
    "/reconciliation/investigations",
    "/reconciliation/matching",
    "/reconciliation/threading",
    "/reconciliation/copilot",
    "/reconciliation/feedback",
  ],
  "settlements-specialist": [
    "/settlements/dashboard",
    "/settlements/cutoff-queue",
    "/settlements/upstream-failures",
    "/settlements/payments",
    "/settlements/cutoffs",
    "/settlements/disposition",
    "/settlements/remediation",
    "/settlements/evidence",
    "/settlements/patterns",
  ],
  "risk-controller": [
    "/risk/dashboard",
    "/risk/exposure",
    "/risk/compliance",
    "/risk/audit",
    "/risk/governance",
    "/risk/model-risk",
    "/risk/reporting",
    "/risk/stress-testing",
    "/risk/audit-review",
    "/risk/escalations",
  ],
};

const SHARED_ROUTES = [
  "/shared/exceptions",
  "/shared/ai-copilot",
  "/shared/notifications",
];

function pageFileForHref(href: string): string {
  if (href.startsWith("/overview") || href.startsWith("/shared/")) {
    return `${WEB_ROOT}src/app${href}/page.tsx`;
  }
  return `${WEB_ROOT}src/app/(workspace)${href}/page.tsx`;
}

describe("role navigation", () => {
  it("has a sidebar config for every role", () => {
    for (const role of ROLE_LIST) {
      expect(ROLE_SIDEBAR_CONFIG[role.id]).toBeDefined();
      expect(getRoleSidebarGroups(role.id)).toBe(ROLE_SIDEBAR_CONFIG[role.id].groups);
      expect(ROLE_SIDEBAR_CONFIG[role.id].workspaceLabel.length).toBeGreaterThan(0);
    }
    expect(Object.keys(ROLE_SIDEBAR_CONFIG).sort()).toEqual(
      ROLE_LIST.map((role) => role.id).sort(),
    );
  });

  it("shows Overview and every shared page for every role", () => {
    for (const role of ROLE_LIST) {
      const groups = getRoleSidebarGroups(role.id);
      const overviewGroup = groups.find((group) => group.title === "Control Tower");
      expect(overviewGroup?.items.map((item) => item.href)).toEqual(["/overview"]);

      const shared = groups.find((group) => group.title === "Shared");
      expect(shared?.items.map((item) => item.href)).toEqual(SHARED_ROUTES);
    }
  });

  it("shows all pages of the role's own workspace only", () => {
    for (const role of ROLE_LIST) {
      const hrefs = getRoleSidebarGroups(role.id)
        .flatMap((group) => group.items.map((item) => item.href))
        .filter((href) => href !== "/overview" && !href.startsWith("/shared/"));

      expect(hrefs).toEqual(EXPECTED_WORKSPACE_ROUTES[role.id]);
      for (const href of hrefs) {
        expect(href.startsWith(WORKSPACE_PREFIX[role.id])).toBe(true);
      }
      for (const otherRole of ROLE_LIST) {
        if (otherRole.id === role.id) continue;
        for (const href of hrefs) {
          expect(href.startsWith(WORKSPACE_PREFIX[otherRole.id])).toBe(false);
        }
      }
    }
  });

  it("does not repeat a link inside one role menu", () => {
    for (const role of ROLE_LIST) {
      const hrefs = getRoleSidebarGroups(role.id).flatMap((group) =>
        group.items.map((item) => item.href),
      );
      expect(new Set(hrefs).size).toBe(hrefs.length);
    }
  });

  it("links only to pages that exist", () => {
    for (const role of ROLE_LIST) {
      for (const group of getRoleSidebarGroups(role.id)) {
        for (const item of group.items) {
          expect(
            existsSync(pageFileForHref(item.href)),
            `${role.id}: ${item.href} has no page file`,
          ).toBe(true);
        }
      }
    }
  });
});
