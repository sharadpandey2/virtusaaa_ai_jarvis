import { Body, Controller, Get, Post } from "@nestjs/common";
import { AppService, type IngestPayload } from "./app.service";

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get("health")
  health() {
    return { status: "ok", service: "api-gateway" };
  }

  @Post("api/transactions/ingest")
  async ingest(@Body() body: IngestPayload) {
    return this.appService.publishRawIngestion(body);
  }

  @Post("api/forecasts/liquidity")
  async forecastLiquidity(@Body() body: Record<string, unknown>) {
    return this.appService.proxyMlWorkers("/predict/liquidity-forecast", body);
  }

  @Post("api/copilot/briefing")
  async copilotBriefing(@Body() body: Record<string, unknown>) {
    return this.appService.proxyMlWorkers("/copilot/briefing", body);
  }

  @Get("api/cases")
  async listCases() {
    return this.appService.listAlertCases();
  }
}
