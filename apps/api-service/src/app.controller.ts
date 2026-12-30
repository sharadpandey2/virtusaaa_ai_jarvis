import { BadRequestException, Body, Controller, Get, Inject, Post, Query, Req, UseGuards } from "@nestjs/common";
import { AppService, type IngestPayload } from "./app.service";
import { AuthGuard, Roles } from "./auth.guard";
import { cacheGetOrSet } from "./lib/cache";
import {
  copilotBriefingBodySchema,
  generateCopilotBriefing,
  listRecentCopilotBriefings,
} from "./lib/copilot";

@Controller()
export class AppController {
  constructor(@Inject(AppService) private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get("health")
  health() {
    return { status: "ok", service: "api-gateway" };
  }

  @Get("api/health")
  apiHealth() {
    return { status: "ok", service: "api-gateway" };
  }

  @UseGuards(AuthGuard)
  @Get("api/me")
  me(@Req() req: { user: Record<string, unknown> }) {
    return { user: req.user };
  }

  @UseGuards(AuthGuard)
  @Roles("liquidity-manager", "recon-analyst", "settlements-specialist")
  @Post("api/transactions/ingest")
  async ingest(@Body() body: IngestPayload) {
    return this.appService.publishRawIngestion(body);
  }

  @UseGuards(AuthGuard)
  @Roles("liquidity-manager", "risk-controller")
  @Post("api/forecasts/liquidity")
  async forecastLiquidity(@Body() body: Record<string, unknown>) {
    return this.appService.proxyMlWorkers("/predict/liquidity-forecast", body);
  }

  @UseGuards(AuthGuard)
  @Roles("liquidity-manager", "recon-analyst", "settlements-specialist", "risk-controller")
  @Post("api/copilot/briefing")
  async copilotBriefing(
    @Body() body: unknown,
    @Req() req: { user?: { id?: unknown } },
  ) {
    const parsed = copilotBriefingBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues[0]?.message ?? "Invalid request body");
    }
    const data = parsed.data;
    const userIdRaw = req.user?.id;
    return generateCopilotBriefing({
      query: data.query,
      contextMetrics: data.context_metrics ?? data.contextMetrics ?? {},
      topK: data.top_k ?? data.topK,
      caseId: data.case_id ?? data.caseId ?? null,
      entityId: data.entity_id ?? data.entityId ?? null,
      userId: typeof userIdRaw === "string" && userIdRaw.length > 0 ? userIdRaw : null,
    });
  }

  @UseGuards(AuthGuard)
  @Roles("liquidity-manager", "recon-analyst", "settlements-specialist", "risk-controller")
  @Get("api/copilot/briefings")
  async copilotBriefings(
    @Req() req: { user?: { id?: unknown } },
    @Query("limit") limitRaw?: string,
  ) {
    const parsedLimit = Number.parseInt(limitRaw ?? "10", 10);
    const limit = Math.min(Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 10, 1), 50);
    const userIdRaw = req.user?.id;
    const userId = typeof userIdRaw === "string" && userIdRaw.length > 0 ? userIdRaw : null;
    const briefings = await listRecentCopilotBriefings({ userId, limit });
    return { briefings };
  }

  @UseGuards(AuthGuard)
  @Roles("liquidity-manager", "recon-analyst", "settlements-specialist", "risk-controller")
  @Get("api/cases")
  async listCases(
    @Query("limit") limitRaw?: string,
    @Query("offset") offsetRaw?: string,
  ) {
    const limit = Math.min(Math.max(Number.parseInt(limitRaw ?? "50", 10) || 50, 1), 100);
    const offset = Math.max(Number.parseInt(offsetRaw ?? "0", 10) || 0, 0);
    return cacheGetOrSet(
      `api:cases:${limit}:${offset}`,
      () => this.appService.listAlertCases(limit, offset),
      30,
    );
  }
}
