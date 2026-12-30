import { describe, expect, it, vi } from "vitest";
import { JobsController } from "./jobs.controller";

describe("JobsController", () => {
  it("enqueues allowed job types", async () => {
    const jobsService = {
      enqueue: vi.fn().mockResolvedValue({ jobId: "j1", name: "reconcile", status: "queued" }),
    };
    const controller = new JobsController(jobsService as any);

    const res = await controller.enqueueJob({ name: "reconcile", data: { batchId: "b1" } });
    expect(res).toEqual({ jobId: "j1", name: "reconcile", status: "queued" });
    expect(jobsService.enqueue).toHaveBeenCalledWith("reconcile", { batchId: "b1" });
  });

  it("rejects unsupported job types", async () => {
    const jobsService = { enqueue: vi.fn() };
    const controller = new JobsController(jobsService as any);

    const res = await controller.enqueueJob({ name: "unknown-job" });
    expect(res).toEqual({
      error: "unsupported job type",
      allowed: ["reconcile", "liquidity-forecast", "copilot-briefing"],
    });
    expect(jobsService.enqueue).not.toHaveBeenCalled();
  });
});
