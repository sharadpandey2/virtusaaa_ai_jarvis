import { Body, Controller, Inject, Post, UseGuards } from "@nestjs/common";
import { AuthGuard, Roles } from "./auth.guard";
import { JobsService } from "./jobs.service";

const JOB_TYPES = ["reconcile", "liquidity-forecast", "copilot-briefing"];

@Controller()
export class JobsController {
  constructor(@Inject(JobsService) private readonly jobsService: JobsService) {}

  @UseGuards(AuthGuard)
  @Roles("liquidity-manager", "recon-analyst", "settlements-specialist", "risk-controller")
  @Post("api/jobs")
  async enqueueJob(@Body() body: { name?: string; data?: Record<string, unknown> }) {
    const name = body?.name ?? "";
    if (!JOB_TYPES.includes(name)) {
      return { error: "unsupported job type", allowed: JOB_TYPES };
    }
    return this.jobsService.enqueue(name, body?.data ?? {});
  }
}
