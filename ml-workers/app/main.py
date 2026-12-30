from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.grpc_server import start_grpc_server
from app.models import (
    _load_anomaly_model,
    detect_anomalies,
    forecast_liquidity,
    generate_guardrailed_briefing,
)
from app.schemas import (
    AnomalyPredictRequest,
    AnomalyPredictResponse,
    CopilotBriefingRequest,
    CopilotBriefingResponse,
    LiquidityForecastRequest,
    LiquidityForecastResponse,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    grpc_server = start_grpc_server()
    try:
        yield
    finally:
        grpc_server.stop(grace=2)


app = FastAPI(
    title="Cash Liquidity ML Workers",
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/predict/anomaly", response_model=AnomalyPredictResponse)
def predict_anomaly(request: AnomalyPredictRequest) -> AnomalyPredictResponse:
    return detect_anomalies(request)


@app.post("/predict/liquidity-forecast", response_model=LiquidityForecastResponse)
def predict_liquidity_forecast(
    request: LiquidityForecastRequest,
) -> LiquidityForecastResponse:
    return forecast_liquidity(request)


@app.post("/copilot/briefing", response_model=CopilotBriefingResponse)
def copilot_briefing(request: CopilotBriefingRequest) -> CopilotBriefingResponse:
    return generate_guardrailed_briefing(request)


@app.post("/reload-model")
def reload_model() -> dict[str, str]:
    _load_anomaly_model()
    return {"status": "reloaded"}
