import { describe, expect, it, vi, beforeEach } from "vitest";
import { BadRequestException } from "@nestjs/common";
import { AppController } from "./app.controller";
import * as copilot from "./lib/copilot";
import * as cache from "./lib/cache";

vi.mock("./lib/cache", async () => {
  const actual = await vi.importActual<typeof import("./lib/cache")>("./lib/cache");
  return {
    ...actual,
    cacheGetOrSet: vi.fn((_key: string, fn: () => Promise<unknown>) => fn()),
  };
});

vi.mock("./lib/copilot", async () => {
  const actual = await vi.importActual<typeof import("./lib/copilot")>("./lib/copilot");
  return {
    ...actual,
    generateCopilotBriefing: vi.fn(),
    listRecentCopilotBriefings: vi.fn(),
  };
});

describe("AppController", () => {
  let appService: {
    getHello: ReturnType<typeof vi.fn>;
    publishRawIngestion: ReturnType<typeof vi.fn>;
    proxyMlWorkers: ReturnType<typeof vi.fn>;
    listAlertCases: ReturnType<typeof vi.fn>;
  };
  let controller: AppController;

  beforeEach(() => {
    vi.clearAllMocks();
    appService = {
      getHello: vi.fn().mockReturnValue("hello"),
      publishRawIngestion: vi.fn().mockResolvedValue({ ok: true }),
      proxyMlWorkers: vi.fn().mockResolvedValue({ forecast: [] }),
      listAlertCases: vi.fn().mockResolvedValue({ cases: [] }),
    };
    controller = new AppController(appService as any);
  });

  it("returns health status", () => {
    expect(controller.health()).toEqual({ status: "ok", service: "api-gateway" });
  });

  it("returns current user on /api/me", () => {
    const user = { id: "u1", role: "liquidity-manager" };
    expect(controller.me({ user })).toEqual({ user });
  });

  it("forwards ingest payload to appService", async () => {
    const payload = { id: "tx-1" } as any;
    await expect(controller.ingest(payload)).resolves.toEqual({ ok: true });
    expect(appService.publishRawIngestion).toHaveBeenCalledWith(payload);
  });

  it("forwards liquidity forecast to ML workers proxy", async () => {
    const body = { entityId: "e1" };
    await expect(controller.forecastLiquidity(body)).resolves.toEqual({ forecast: [] });
    expect(appService.proxyMlWorkers).toHaveBeenCalledWith("/predict/liquidity-forecast", body);
  });

  it("rejects invalid copilot briefing body", async () => {
    await expect(controller.copilotBriefing({}, { user: { id: "u1" } })).rejects.toThrow(
      BadRequestException,
    );
  });

  it("generates copilot briefing for valid request", async () => {
    vi.mocked(copilot.generateCopilotBriefing).mockResolvedValueOnce({ summary: "ok" } as any);
    const result = await controller.copilotBriefing(
      { query: "Check liquidity" },
      { user: { id: "u1" } },
    );
    expect(result).toEqual({ summary: "ok" });
    expect(copilot.generateCopilotBriefing).toHaveBeenCalledWith(
      expect.objectContaining({ query: "Check liquidity", userId: "u1" }),
    );
  });

  it("clamps limit on copilotBriefings", async () => {
    vi.mocked(copilot.listRecentCopilotBriefings).mockResolvedValueOnce([] as any);
    await controller.copilotBriefings({ user: { id: "u1" } }, "999");
    expect(copilot.listRecentCopilotBriefings).toHaveBeenCalledWith({ userId: "u1", limit: 50 });
  });

  it("clamps limit and offset on listCases and uses cacheGetOrSet", async () => {
    await controller.listCases("500", "-5");
    expect(cache.cacheGetOrSet).toHaveBeenCalledWith("api:cases:100:0", expect.any(Function), 30);
    expect(appService.listAlertCases).toHaveBeenCalledWith(100, 0);
  });
});
