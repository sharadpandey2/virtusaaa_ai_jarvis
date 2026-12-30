import json
import grpc
from fastapi.testclient import TestClient

from app.grpc_server import start_grpc_server
from app.main import app


def test_health_and_ml_endpoints(monkeypatch):
    monkeypatch.setenv("GRPC_PORT", "0")
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        assert res.json() == {"status": "ok"}

        anomaly_res = client.post(
            "/predict/anomaly",
            json={
                "entity_id": "ent-1",
                "transactions": [
                    {
                        "transaction_id": "tx-normal",
                        "amount": 5000,
                        "velocity_1h": 1.5,
                        "counterparty_risk": 0.05,
                        "hour_of_day": 14,
                    },
                    {
                        "transaction_id": "tx-spike",
                        "amount": 5000000,
                        "velocity_1h": 25.0,
                        "counterparty_risk": 0.95,
                        "hour_of_day": 3,
                        "cross_border": True,
                    },
                ],
            },
        )
        assert anomaly_res.status_code == 200
        anomaly_body = anomaly_res.json()
        assert anomaly_body["model"] == "isolation_forest"
        assert anomaly_body["results"][1]["is_anomaly"] is True

        forecast_res = client.post(
            "/predict/liquidity-forecast",
            json={
                "account_id": "acct-1",
                "currency": "USD",
                "current_balance": 100000.0,
                "minimum_buffer": 95000.0,
                "horizon_hours": 6,
                "historical_flows": [
                    {"inflow": 10000, "outflow": 12000, "hour_of_day": h % 24}
                    for h in range(12)
                ],
            },
        )
        assert forecast_res.status_code == 200
        forecast_body = forecast_res.json()
        assert forecast_body["model"] == "gbdt_quantile_forecaster"
        assert len(forecast_body["forecasts"]) == 6

        briefing_res = client.post(
            "/copilot/briefing",
            json={
                "query": "intraday buffer breach",
                "context_metrics": {"current_balance": 100000, "var_95": 12500},
            },
        )
        assert briefing_res.status_code == 200
        briefing_body = briefing_res.json()
        assert briefing_body["numeric_verification"]["passed"] is True
        assert len(briefing_body["citations"]) >= 1


def test_grpc_roundtrip():
    server = start_grpc_server(port=50059)
    try:
        with grpc.insecure_channel("127.0.0.1:50059") as channel:
            stub = channel.unary_unary("/ml.MLWorkersService/PredictAnomaly")
            raw = stub(
                json.dumps(
                    {
                        "entity_id": "ent-grpc",
                        "transactions": [
                            {"transaction_id": "tx-1", "amount": 1000, "hour_of_day": 11}
                        ],
                    }
                ).encode("utf-8")
            )
            data = json.loads(raw.decode("utf-8"))
            assert data["entity_id"] == "ent-grpc"
            assert data["model"] == "isolation_forest"
    finally:
        server.stop(grace=1)
