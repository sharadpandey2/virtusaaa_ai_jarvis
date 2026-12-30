import { describe, expect, it } from "vitest";
import { contract } from "./index";

describe("packages/api ts-rest contract", () => {
  it("exposes all core api-service routes", () => {
    expect(contract.healthCheck.path).toBe("/health");
    expect(contract.me.path).toBe("/api/me");
    expect(contract.ingestTransaction.path).toBe("/api/transactions/ingest");
    expect(contract.forecastLiquidity.path).toBe("/api/forecasts/liquidity");
    expect(contract.copilotBriefing.path).toBe("/api/copilot/briefing");
    expect(contract.listCopilotBriefings.path).toBe("/api/copilot/briefings");
    expect(contract.listCases.path).toBe("/api/cases");
    expect(contract.enqueueJob.path).toBe("/api/jobs");
  });

  it("validates enqueueJob allowed job names", () => {
    const schema = contract.enqueueJob.body;
    expect(schema.safeParse({ name: "reconcile" }).success).toBe(true);
    expect(schema.safeParse({ name: "liquidity-forecast" }).success).toBe(true);
    expect(schema.safeParse({ name: "copilot-briefing" }).success).toBe(true);
    expect(schema.safeParse({ name: "invalid-job" }).success).toBe(false);
  });
});
