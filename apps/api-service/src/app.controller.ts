import { Body, Controller, Get, Inject, Post, Req, UseGuards } from "@nestjs/common";
import { AppService, type IngestPayload } from "./app.service";
import { AuthGuard, Roles } from "./auth.guard";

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
  async copilotBriefing(@Body() body: Record<string, unknown>) {
    return this.appService.proxyMlWorkers("/copilot/briefing", body);
  }

  @UseGuards(AuthGuard)
  @Roles("liquidity-manager", "recon-analyst", "settlements-specialist", "risk-controller")
  @Get("api/cases")
  async listCases() {
    return this.appService.listAlertCases();
  }
}
