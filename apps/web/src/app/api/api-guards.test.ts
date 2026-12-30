import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  class WorkspaceActionError extends Error {
    constructor(
      public readonly status: number,
      message: string,
    ) {
      super(message);
      this.name = "WorkspaceActionError";
    }
  }
  return {
    cookies: vi.fn(),
    getSession: vi.fn(),
    getAccessForEmail: vi.fn(),
    listAlertCases: vi.fn(),
    syncAlertCasesToReconciliationBreaks: vi.fn(),
    listLiveTransactions: vi.fn(),
    publishRawIngestion: vi.fn(),
    readWorkspaceState: vi.fn(),
    runWorkspaceAction: vi.fn(),
    buildLiveCopilotContext: vi.fn(),
    generateCopilotBriefing: vi.fn(),
    listRecentCopilotBriefings: vi.fn(),
    WorkspaceActionError,
  };
});

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({ getSession: mocks.getSession }),
}));
vi.mock("@Cash-Liquidity/db/workspace-access-store", () => ({
  getAccessForEmail: mocks.getAccessForEmail,
}));
vi.mock("@Cash-Liquidity/db/alert-cases", () => ({
  listAlertCases: mocks.listAlertCases,
}));
vi.mock("@Cash-Liquidity/db/alert-bridge", () => ({
  syncAlertCasesToReconciliationBreaks: mocks.syncAlertCasesToReconciliationBreaks,
}));
vi.mock("@Cash-Liquidity/db/live-transactions", () => ({
  listLiveTransactions: mocks.listLiveTransactions,
}));
vi.mock("@Cash-Liquidity/db/copilot", async () => {
  const { z } = await import("zod");
  return {
    copilotBriefingBodySchema: z
      .object({
        query: z.string().min(1),
        top_k: z.number().int().optional(),
        topK: z.number().int().optional(),
        case_id: z.string().optional(),
        caseId: z.string().optional(),
        entity_id: z.string().optional(),
        entityId: z.string().optional(),
      })
      .passthrough(),
    generateCopilotBriefing: mocks.generateCopilotBriefing,
    listRecentCopilotBriefings: mocks.listRecentCopilotBriefings,
  };
});
vi.mock("@/lib/kafka-producer", () => ({
  publishRawIngestion: mocks.publishRawIngestion,
}));
vi.mock("@/lib/workspace-actions", () => ({
  WorkspaceActionError: mocks.WorkspaceActionError,
  readWorkspaceState: mocks.readWorkspaceState,
  runWorkspaceAction: mocks.runWorkspaceAction,
}));
vi.mock("@/lib/copilot-live", () => ({
  buildLiveCopilotContext: mocks.buildLiveCopilotContext,
}));

import { GET as getCases } from "@/app/api/cases/route";
import { GET as getRiskAlertCases } from "@/app/api/risk/alert-cases/route";
import { GET as getReconAlertCases } from "@/app/api/reconciliation/alert-cases/route";
import {
  GET as getLiveFeed,
  POST as postLiveFeed,
} from "@/app/api/settlements/live/route";
import {
  GET as getWorkspace,
  POST as postWorkspace,
} from "@/app/api/workspaces/[workspace]/route";
import { GET as getCopilotContext } from "@/app/api/copilot/context/route";
import {
  GET as getCopilotBriefing,
  POST as postCopilotBriefing,
} from "@/app/api/copilot/briefing/route";

const SANDBOX = "cash_liquidity_sandbox_mode";
const ROLE = "cash_liquidity_active_role";

function setCookies(values: Record<string, string>) {
  mocks.cookies.mockResolvedValue({
    get: (name: string) =>
      name in values ? { name, value: values[name] } : undefined,
  });
}

function setSandbox(role: string | null) {
  setCookies(role ? { [SANDBOX]: "1", [ROLE]: role } : { [SANDBOX]: "1" });
}

function setSignedIn(user: { email?: string; role?: string; name?: string; id?: string } | null) {
  setCookies({});
  mocks.getSession.mockResolvedValue(
    user
      ? { data: { user }, error: null }
      : { data: null, error: { message: "No session" } },
  );
}

function workspaceContext(workspace: string) {
  return { params: Promise.resolve({ workspace }) };
}

function jsonRequest(url: string, body?: unknown): Request {
  return new Request(url, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  setCookies({});
  mocks.getSession.mockResolvedValue({ data: null, error: { message: "No session" } });
  mocks.getAccessForEmail.mockResolvedValue(null);
  mocks.listAlertCases.mockResolvedValue([]);
  mocks.syncAlertCasesToReconciliationBreaks.mockResolvedValue([]);
  mocks.listLiveTransactions.mockResolvedValue([]);
  mocks.publishRawIngestion.mockResolvedValue({ queued: true, eventId: "evt-1" });
  mocks.readWorkspaceState.mockResolvedValue({
    state: { ok: true },
    updatedAt: "2026-12-29T10:00:00.000Z",
  });
  mocks.runWorkspaceAction.mockResolvedValue({
    state: { ok: true },
    updatedAt: "2026-12-29T10:00:01.000Z",
  });
  mocks.buildLiveCopilotContext.mockResolvedValue({
    role: "liquidity-manager",
    workspace: "liquidity",
    metrics: { openExceptions: 2 },
    source: "database",
  });
  mocks.generateCopilotBriefing.mockResolvedValue({
    briefing_id: "b-1",
    briefing: "Brief",
    citations: [],
    numeric_verification: { passed: true, verified_numbers: [], ungrounded_numbers: [], policy_action: "allow" },
    model_name: "test",
    guardrail_passed: true,
    latency_ms: 10,
  });
  mocks.listRecentCopilotBriefings.mockResolvedValue([]);
});

describe("API guards: no session and no sandbox", () => {
  it("rejects every guarded route with 401", async () => {
    const responses = await Promise.all([
      getCases(),
      getRiskAlertCases(),
      getReconAlertCases(),
      getLiveFeed(),
      postLiveFeed(jsonRequest("http://localhost/api/settlements/live", {})),
      getWorkspace(jsonRequest("http://localhost/api/workspaces/shared"), workspaceContext("shared")),
      postWorkspace(
        jsonRequest("http://localhost/api/workspaces/liquidity", { action: "funding.decide" }),
        workspaceContext("liquidity"),
      ),
      getCopilotContext(),
      getCopilotBriefing(jsonRequest("http://localhost/api/copilot/briefing")),
      postCopilotBriefing(jsonRequest("http://localhost/api/copilot/briefing", { query: "hi" })),
    ]);
    for (const response of responses) {
      expect(response.status).toBe(401);
    }
    expect(mocks.listAlertCases).not.toHaveBeenCalled();
    expect(mocks.syncAlertCasesToReconciliationBreaks).not.toHaveBeenCalled();
    expect(mocks.readWorkspaceState).not.toHaveBeenCalled();
    expect(mocks.runWorkspaceAction).not.toHaveBeenCalled();
    expect(mocks.buildLiveCopilotContext).not.toHaveBeenCalled();
  });

  it("rejects a sandbox request that has no valid role", async () => {
    setSandbox(null);
    const response = await getCases();
    expect(response.status).toBe(403);
    expect(mocks.syncAlertCasesToReconciliationBreaks).not.toHaveBeenCalled();
  });
});

describe("/api/cases", () => {
  it("allows a sandbox user with any valid role", async () => {
    setSandbox("recon-analyst");
    mocks.syncAlertCasesToReconciliationBreaks.mockResolvedValue([
      { caseId: "CASE-1" },
    ]);
    const response = await getCases();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      cases: [{ caseId: "CASE-1" }],
      count: 1,
    });
  });

  it("allows a signed-in user", async () => {
    setSignedIn({ email: "analyst@example.com", id: "user-1" });
    const response = await getCases();
    expect(response.status).toBe(200);
  });
});

describe("/api/risk/alert-cases", () => {
  it("rejects the wrong sandbox role", async () => {
    setSandbox("liquidity-manager");
    const response = await getRiskAlertCases();
    expect(response.status).toBe(403);
    expect(mocks.listAlertCases).not.toHaveBeenCalled();
  });

  it("allows the sandbox risk-controller role", async () => {
    setSandbox("risk-controller");
    mocks.listAlertCases.mockResolvedValue([{ case_id: "CASE-RISK" }]);
    const response = await getRiskAlertCases();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      alertCases: [{ case_id: "CASE-RISK" }],
    });
    expect(mocks.listAlertCases).toHaveBeenCalledWith(25);
  });

  it("uses the signed-in session role when there is no access grant", async () => {
    setSignedIn({ email: "risk.analyst@example.com" });
    const allowed = await getRiskAlertCases();
    expect(allowed.status).toBe(200);

    setSignedIn({ email: "recon.analyst@example.com" });
    const denied = await getRiskAlertCases();
    expect(denied.status).toBe(403);
  });

  it("uses the admin access grant for a signed-in user", async () => {
    setSignedIn({ email: "ops@example.com" });
    mocks.getAccessForEmail.mockResolvedValue({ workspaces: ["risk"] });
    const response = await getRiskAlertCases();
    expect(response.status).toBe(200);
  });

  it("returns 503 when the database read fails", async () => {
    setSandbox("risk-controller");
    mocks.listAlertCases.mockRejectedValue(new Error("DB down"));
    const response = await getRiskAlertCases();
    expect(response.status).toBe(503);
  });
});

describe("/api/reconciliation/alert-cases", () => {
  it("rejects the wrong sandbox role", async () => {
    setSandbox("risk-controller");
    const response = await getReconAlertCases();
    expect(response.status).toBe(403);
    expect(mocks.listAlertCases).not.toHaveBeenCalled();
  });

  it("allows the sandbox recon-analyst role", async () => {
    setSandbox("recon-analyst");
    const response = await getReconAlertCases();
    expect(response.status).toBe(200);
    expect(mocks.listAlertCases).toHaveBeenCalledWith(25);
  });
});

describe("/api/settlements/live", () => {
  it("rejects GET and POST for the wrong sandbox role", async () => {
    setSandbox("risk-controller");
    const getResponse = await getLiveFeed();
    expect(getResponse.status).toBe(403);
    const postResponse = await postLiveFeed(
      jsonRequest("http://localhost/api/settlements/live", { preset: "standard" }),
    );
    expect(postResponse.status).toBe(403);
    expect(mocks.listLiveTransactions).not.toHaveBeenCalled();
    expect(mocks.publishRawIngestion).not.toHaveBeenCalled();
  });

  it("allows GET for the settlements-specialist sandbox role", async () => {
    setSandbox("settlements-specialist");
    mocks.listLiveTransactions.mockResolvedValue([{ transaction_id: "TX-1" }]);
    const response = await getLiveFeed();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      transactions: [{ transaction_id: "TX-1" }],
    });
    expect(mocks.listLiveTransactions).toHaveBeenCalledWith(15);
  });

  it("publishes the selected sample preset for the settlements-specialist role", async () => {
    setSandbox("settlements-specialist");
    const response = await postLiveFeed(
      jsonRequest("http://localhost/api/settlements/live", { preset: "high_value" }),
    );
    expect(response.status).toBe(200);
    expect(mocks.publishRawIngestion).toHaveBeenCalledTimes(1);
    const call = mocks.publishRawIngestion.mock.calls[0]![0] as {
      format: string;
      transaction: { amount: number; accountId: string };
    };
    expect(call.format).toBe("JSON");
    expect(call.transaction.amount).toBe(2_400_000);
    expect(call.transaction.accountId).toBe("NOSTRO-USD-0014");
  });

  it("returns 503 when Kafka is not reachable", async () => {
    setSandbox("settlements-specialist");
    mocks.publishRawIngestion.mockRejectedValue(new Error("kafka down"));
    const response = await postLiveFeed(
      jsonRequest("http://localhost/api/settlements/live", {}),
    );
    expect(response.status).toBe(503);
  });
});

describe("/api/workspaces/[workspace]", () => {
  it("returns 404 for an unknown workspace before any auth check", async () => {
    const response = await getWorkspace(
      jsonRequest("http://localhost/api/workspaces/unknown"),
      workspaceContext("unknown"),
    );
    expect(response.status).toBe(404);
    expect(mocks.readWorkspaceState).not.toHaveBeenCalled();
  });

  it("guards each workspace with its role", async () => {
    const cases: Array<[string, string, number]> = [
      ["settlements", "risk-controller", 403],
      ["risk", "recon-analyst", 403],
      ["liquidity", "settlements-specialist", 403],
      ["reconciliation", "liquidity-manager", 403],
      ["shared", "recon-analyst", 200],
      ["risk", "risk-controller", 200],
      ["settlements", "settlements-specialist", 200],
      ["liquidity", "liquidity-manager", 200],
      ["reconciliation", "recon-analyst", 200],
    ];

    for (const [workspace, role, expectedStatus] of cases) {
      setSandbox(role);
      mocks.readWorkspaceState.mockClear();
      const response = await getWorkspace(
        jsonRequest(`http://localhost/api/workspaces/${workspace}`),
        workspaceContext(workspace),
      );
      expect(response.status, `${workspace} with ${role}`).toBe(expectedStatus);
      if (expectedStatus === 200) {
        expect(mocks.readWorkspaceState).toHaveBeenCalledWith(workspace);
      } else {
        expect(mocks.readWorkspaceState).not.toHaveBeenCalled();
      }
    }
  });

  it("guards POST actions with the same workspace role", async () => {
    setSandbox("settlements-specialist");
    const denied = await postWorkspace(
      jsonRequest("http://localhost/api/workspaces/risk", {
        action: "policies.approve",
        payload: { policyId: "POL-1" },
      }),
      workspaceContext("risk"),
    );
    expect(denied.status).toBe(403);
    expect(mocks.runWorkspaceAction).not.toHaveBeenCalled();

    setSandbox("risk-controller");
    const allowed = await postWorkspace(
      jsonRequest("http://localhost/api/workspaces/risk", {
        action: "policies.approve",
        payload: { policyId: "POL-1" },
      }),
      workspaceContext("risk"),
    );
    expect(allowed.status).toBe(200);
    expect(mocks.runWorkspaceAction).toHaveBeenCalledTimes(1);
    const actor = mocks.runWorkspaceAction.mock.calls[0]![3] as { role: string };
    expect(actor.role).toBe("risk-controller");
  });

  it("returns 400 for an invalid action body after the auth check passes", async () => {
    setSandbox("liquidity-manager");
    const response = await postWorkspace(
      jsonRequest("http://localhost/api/workspaces/liquidity", { payload: {} }),
      workspaceContext("liquidity"),
    );
    expect(response.status).toBe(400);
    expect(mocks.runWorkspaceAction).not.toHaveBeenCalled();
  });

  it("maps a WorkspaceActionError status to the response", async () => {
    setSandbox("liquidity-manager");
    mocks.runWorkspaceAction.mockRejectedValue(
      new mocks.WorkspaceActionError(409, "Already decided."),
    );
    const response = await postWorkspace(
      jsonRequest("http://localhost/api/workspaces/liquidity", {
        action: "funding.decide",
        payload: { id: "FND-1" },
      }),
      workspaceContext("liquidity"),
    );
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({ error: "Already decided." });
  });
});

describe("/api/copilot routes", () => {
  it("allows any valid sandbox role on context and briefing", async () => {
    setSandbox("recon-analyst");
    const contextResponse = await getCopilotContext();
    expect(contextResponse.status).toBe(200);

    const historyResponse = await getCopilotBriefing(
      jsonRequest("http://localhost/api/copilot/briefing?limit=5"),
    );
    expect(historyResponse.status).toBe(200);
    expect(mocks.listRecentCopilotBriefings).toHaveBeenCalledWith({
      userId: null,
      limit: 5,
    });

    const briefingResponse = await postCopilotBriefing(
      jsonRequest("http://localhost/api/copilot/briefing", { query: "Check breaks" }),
    );
    expect(briefingResponse.status).toBe(200);
    expect(mocks.generateCopilotBriefing).toHaveBeenCalledWith(
      expect.objectContaining({
        query: "Check breaks",
        contextMetrics: { openExceptions: 2 },
        userId: null,
      }),
    );
  });

  it("returns 400 for a briefing with an empty query", async () => {
    setSandbox("liquidity-manager");
    const response = await postCopilotBriefing(
      jsonRequest("http://localhost/api/copilot/briefing", { query: "" }),
    );
    expect(response.status).toBe(400);
    expect(mocks.generateCopilotBriefing).not.toHaveBeenCalled();
  });
});
