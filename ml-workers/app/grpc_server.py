from concurrent import futures
import json
import os
from typing import Callable

import grpc

from app.models import (
    detect_anomalies,
    forecast_liquidity,
    generate_guardrailed_briefing,
)
from app.schemas import (
    AnomalyPredictRequest,
    CopilotBriefingRequest,
    LiquidityForecastRequest,
)


def _json_unary_handler(
    fn: Callable[[dict], dict],
) -> grpc.RpcMethodHandler:
    def _handle(request_bytes: bytes, _context: grpc.ServicerContext) -> bytes:
        payload = json.loads(request_bytes.decode("utf-8"))
        response = fn(payload)
        return json.dumps(response).encode("utf-8")

    return grpc.unary_unary_rpc_method_handler(_handle)


def _predict_anomaly_rpc(payload: dict) -> dict:
    req = AnomalyPredictRequest(**payload)
    return detect_anomalies(req).model_dump()


def _predict_forecast_rpc(payload: dict) -> dict:
    req = LiquidityForecastRequest(**payload)
    return forecast_liquidity(req).model_dump()


def _copilot_briefing_rpc(payload: dict) -> dict:
    req = CopilotBriefingRequest(**payload)
    return generate_guardrailed_briefing(req).model_dump()


def start_grpc_server(port: int | None = None) -> grpc.Server:
    """Start gRPC server exposing MLWorkersService methods on HTTP/2."""
    bind_port = port if port is not None else int(os.getenv("GRPC_PORT", "50051"))
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=4))
    handlers = {
        "PredictAnomaly": _json_unary_handler(_predict_anomaly_rpc),
        "PredictLiquidityForecast": _json_unary_handler(_predict_forecast_rpc),
        "CopilotBriefing": _json_unary_handler(_copilot_briefing_rpc),
    }
    generic_handler = grpc.method_handlers_generic_handler(
        "ml.MLWorkersService", handlers
    )
    server.add_generic_rpc_handlers((generic_handler,))
    server.add_insecure_port(f"[::]:{bind_port}")
    server.start()
    return server
