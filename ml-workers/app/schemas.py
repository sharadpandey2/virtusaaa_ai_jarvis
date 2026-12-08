from typing import Any
from pydantic import BaseModel, Field


class TransactionSample(BaseModel):
    transaction_id: str | None = None
    amount: float = Field(..., ge=0)
    velocity_1h: float = Field(default=1.0, ge=0)
    counterparty_risk: float = Field(default=0.1, ge=0.0, le=1.0)
    hour_of_day: int = Field(default=12, ge=0, le=23)
    cross_border: bool = False


class AnomalyPredictRequest(BaseModel):
    entity_id: str
    transactions: list[TransactionSample] = Field(..., min_length=1)
    contamination: float = Field(default=0.08, gt=0.0, lt=0.5)


class AnomalyResultItem(BaseModel):
    index: int
    transaction_id: str | None = None
    is_anomaly: bool
    anomaly_score: float
    normalized_risk: float
    reason_codes: list[str]


class AnomalyPredictResponse(BaseModel):
    entity_id: str
    model: str
    anomaly_count: int
    results: list[AnomalyResultItem]


class FlowPoint(BaseModel):
    inflow: float = Field(default=0.0, ge=0)
    outflow: float = Field(default=0.0, ge=0)
    net_flow: float | None = None
    hour_of_day: int = Field(default=12, ge=0, le=23)


class LiquidityForecastRequest(BaseModel):
    account_id: str
    currency: str = "USD"
    current_balance: float
    minimum_buffer: float = 0.0
    horizon_hours: int = Field(default=24, ge=1, le=168)
    historical_flows: list[FlowPoint] = Field(default_factory=list)


class ForecastStep(BaseModel):
    step_hour: int
    predicted_net_flow: float
    projected_balance: float
    p10_balance: float
    p50_balance: float
    p90_balance: float


class LiquidityForecastResponse(BaseModel):
    account_id: str
    currency: str
    model: str
    horizon_hours: int
    min_projected_balance: float
    breach_probability: float
    forecasts: list[ForecastStep]


class SopCitation(BaseModel):
    sop_id: str
    title: str
    excerpt: str
    similarity: float
    source: str


class NumericVerificationResult(BaseModel):
    passed: bool
    verified_numbers: list[float]
    ungrounded_numbers: list[float]
    policy_action: str


class CopilotBriefingRequest(BaseModel):
    query: str = Field(..., min_length=1)
    context_metrics: dict[str, Any] = Field(default_factory=dict)
    top_k: int = Field(default=3, ge=1, le=10)


class CopilotBriefingResponse(BaseModel):
    briefing: str
    citations: list[SopCitation]
    numeric_verification: NumericVerificationResult
