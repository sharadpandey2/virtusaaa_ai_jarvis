import hashlib
import math
import os
import re
from typing import Any

import numpy as np
from sklearn.ensemble import GradientBoostingRegressor, IsolationForest
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.schemas import (
    AnomalyPredictRequest,
    AnomalyPredictResponse,
    AnomalyResultItem,
    CopilotBriefingRequest,
    CopilotBriefingResponse,
    ForecastStep,
    LiquidityForecastRequest,
    LiquidityForecastResponse,
    NumericVerificationResult,
    SopCitation,
)

# Fallback treasury SOP corpus used when pgvector is unavailable or unseeded.
DEFAULT_SOPS: list[dict[str, str]] = [
    {
        "sop_id": "SOP-LIQ-001",
        "title": "Intraday Liquidity Buffer Breach Protocol",
        "content": (
            "When projected p10 balance falls below the 10% intraday buffer or minimum buffer "
            "threshold, treasury ops must initiate intra-day repo drawdown within 15 minutes "
            "and notify the liquidity desk."
        ),
    },
    {
        "sop_id": "SOP-FRD-002",
        "title": "Transaction Anomaly & Velocity Escalation",
        "content": (
            "Transactions flagged by Isolation Forest with normalized risk >= 0.75 or "
            "off-hours velocity spikes must be routed to alert-case-service for dual-control "
            "verification before settlement release."
        ),
    },
    {
        "sop_id": "SOP-FX-003",
        "title": "Cross-Border Corridor Liquidity Rebalancing",
        "content": (
            "If forecasted net outflows exceed 25% of corridor liquidity within a 24 hour "
            "horizon, trigger automated sweep from primary nostros and log an immutable audit event."
        ),
    },
]

_NUMBER_PATTERN = re.compile(r"(?<![A-Za-z0-9_-])-?\d+(?:\.\d+)?(?![A-Za-z0-9_-])")


def _tx_to_vector(tx: Any) -> list[float]:
    return [
        math.log1p(max(tx.amount, 0.0)),
        float(tx.velocity_1h),
        float(tx.counterparty_risk),
        math.sin(2.0 * math.pi * tx.hour_of_day / 24.0),
        1.0 if tx.cross_border else 0.0,
    ]


def _baseline_transactions() -> np.ndarray:
    rng = np.random.default_rng(42)
    n = 128
    amounts = rng.lognormal(mean=8.5, sigma=1.1, size=n)
    velocities = rng.uniform(1.0, 4.0, size=n)
    risks = rng.uniform(0.02, 0.25, size=n)
    hours = rng.integers(8, 19, size=n)
    cross_border = rng.binomial(1, 0.15, size=n)
    return np.column_stack(
        [
            np.log1p(amounts),
            velocities,
            risks,
            np.sin(2.0 * math.pi * hours / 24.0),
            cross_border,
        ]
    )


def detect_anomalies(req: AnomalyPredictRequest) -> AnomalyPredictResponse:
    """Run Isolation Forest anomaly scoring over transaction features (FR-2)."""
    tx_matrix = np.array([_tx_to_vector(tx) for tx in req.transactions], dtype=float)
    baseline = _baseline_transactions()
    train_matrix = np.vstack([baseline, tx_matrix])

    model = IsolationForest(
        n_estimators=100,
        contamination=req.contamination,
        random_state=42,
    )
    model.fit(train_matrix)

    preds = model.predict(tx_matrix)
    scores = model.decision_function(tx_matrix)

    results: list[AnomalyResultItem] = []
    anomaly_count = 0

    for idx, tx in enumerate(req.transactions):
        is_anomaly = bool(preds[idx] == -1)
        if is_anomaly:
            anomaly_count += 1
        raw_score = float(scores[idx])
        # Map decision_function (typically [-0.5, 0.5]) to [0, 1] risk where higher = riskier.
        normalized_risk = float(np.clip(0.5 - raw_score, 0.0, 1.0))

        reasons: list[str] = []
        if tx.amount >= 250_000:
            reasons.append("HIGH_AMOUNT_MAGNITUDE")
        if tx.velocity_1h >= 8.0:
            reasons.append("ELEVATED_1H_VELOCITY")
        if tx.counterparty_risk >= 0.6:
            reasons.append("HIGH_COUNTERPARTY_RISK")
        if tx.hour_of_day < 6 or tx.hour_of_day >= 21:
            reasons.append("OFF_HOURS_EXECUTION")
        if is_anomaly and not reasons:
            reasons.append("ISOLATION_FOREST_MULTIVARIATE_OUTLIER")

        results.append(
            AnomalyResultItem(
                index=idx,
                transaction_id=tx.transaction_id,
                is_anomaly=is_anomaly,
                anomaly_score=round(raw_score, 6),
                normalized_risk=round(normalized_risk, 4),
                reason_codes=reasons,
            )
        )

    return AnomalyPredictResponse(
        entity_id=req.entity_id,
        model="isolation_forest",
        anomaly_count=anomaly_count,
        results=results,
    )


def _extract_net_flows(req: LiquidityForecastRequest) -> tuple[list[float], list[int]]:
    flows: list[float] = []
    hours: list[int] = []
    for pt in req.historical_flows:
        net = pt.net_flow if pt.net_flow is not None else (pt.inflow - pt.outflow)
        flows.append(float(net))
        hours.append(int(pt.hour_of_day))
    return flows, hours


def forecast_liquidity(req: LiquidityForecastRequest) -> LiquidityForecastResponse:
    """Forecast hourly net cash flows and quantile balance bands via GBDT (FR-3)."""
    flows, hours = _extract_net_flows(req)
    lag_k = 3

    use_gbdt = len(flows) >= 8
    point_model: GradientBoostingRegressor | None = None
    p10_model: GradientBoostingRegressor | None = None
    p90_model: GradientBoostingRegressor | None = None

    if use_gbdt:
        x_rows: list[list[float]] = []
        y_rows: list[float] = []
        for i in range(lag_k, len(flows)):
            window = flows[i - lag_k : i]
            hr = hours[i]
            x_rows.append(
                [
                    window[-1],
                    window[-2],
                    window[-3],
                    float(np.mean(window)),
                    math.sin(2.0 * math.pi * hr / 24.0),
                    math.cos(2.0 * math.pi * hr / 24.0),
                ]
            )
            y_rows.append(flows[i])

        x_arr = np.array(x_rows, dtype=float)
        y_arr = np.array(y_rows, dtype=float)

        point_model = GradientBoostingRegressor(
            loss="squared_error", n_estimators=50, max_depth=2, random_state=42
        ).fit(x_arr, y_arr)
        p10_model = GradientBoostingRegressor(
            loss="quantile", alpha=0.1, n_estimators=50, max_depth=2, random_state=42
        ).fit(x_arr, y_arr)
        p90_model = GradientBoostingRegressor(
            loss="quantile", alpha=0.9, n_estimators=50, max_depth=2, random_state=42
        ).fit(x_arr, y_arr)

    recent = list(flows[-lag_k:]) if flows else [0.0] * lag_k
    while len(recent) < lag_k:
        recent.insert(0, recent[0] if recent else 0.0)
    last_hour = hours[-1] if hours else 12
    residual_std = float(np.std(flows)) if len(flows) >= 2 else max(abs(req.current_balance) * 0.01, 1.0)

    cum_point = req.current_balance
    cum_p10 = req.current_balance
    cum_p90 = req.current_balance
    forecasts: list[ForecastStep] = []
    breach_steps = 0

    for step in range(1, req.horizon_hours + 1):
        hr = (last_hour + step) % 24
        if use_gbdt and point_model and p10_model and p90_model:
            feats = np.array(
                [
                    [
                        recent[-1],
                        recent[-2],
                        recent[-3],
                        float(np.mean(recent[-lag_k:])),
                        math.sin(2.0 * math.pi * hr / 24.0),
                        math.cos(2.0 * math.pi * hr / 24.0),
                    ]
                ],
                dtype=float,
            )
            pred_flow = float(point_model.predict(feats)[0])
            q10_flow = min(float(p10_model.predict(feats)[0]), pred_flow)
            q90_flow = max(float(p90_model.predict(feats)[0]), pred_flow)
        else:
            mean_flow = float(np.mean(flows)) if flows else 0.0
            pred_flow = mean_flow
            band = 1.2816 * residual_std
            q10_flow = pred_flow - band
            q90_flow = pred_flow + band

        recent.append(pred_flow)
        cum_point += pred_flow
        cum_p10 += q10_flow
        cum_p90 += q90_flow

        if cum_p10 < req.minimum_buffer:
            breach_steps += 1

        forecasts.append(
            ForecastStep(
                step_hour=step,
                predicted_net_flow=round(pred_flow, 2),
                projected_balance=round(cum_point, 2),
                p10_balance=round(min(cum_p10, cum_point), 2),
                p50_balance=round(cum_point, 2),
                p90_balance=round(max(cum_p90, cum_point), 2),
            )
        )

    min_proj = min(step.p10_balance for step in forecasts)
    breach_prob = round(breach_steps / req.horizon_hours, 4)

    return LiquidityForecastResponse(
        account_id=req.account_id,
        currency=req.currency,
        model="gbdt_quantile_forecaster" if use_gbdt else "fallback_baseline_forecaster",
        horizon_hours=req.horizon_hours,
        min_projected_balance=min_proj,
        breach_probability=breach_prob,
        forecasts=forecasts,
    )


def _deterministic_text_embedding(text: str, dims: int = 384) -> list[float]:
    vec = [0.0] * dims
    for token in re.findall(r"[a-z0-9]+", text.lower()):
        digest = hashlib.sha256(token.encode("utf-8")).digest()
        idx = int.from_bytes(digest[:4], "big") % dims
        sign = 1.0 if digest[4] % 2 == 0 else -1.0
        vec[idx] += sign
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [round(v / norm, 6) for v in vec]


def _retrieve_sops_from_pgvector(query: str, top_k: int) -> list[SopCitation] | None:
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        return None
    try:
        import psycopg

        query_vec = "[" + ",".join(str(x) for x in _deterministic_text_embedding(query)) + "]"
        with psycopg.connect(db_url, connect_timeout=2) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT sop_id, title, content, 1 - (embedding <=> %s::vector) AS similarity
                    FROM sop_documents
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s
                    """,
                    (query_vec, query_vec, top_k),
                )
                rows = cur.fetchall()
                if not rows:
                    return None
                return [
                    SopCitation(
                        sop_id=str(row[0]),
                        title=str(row[1]),
                        excerpt=str(row[2]),
                        similarity=round(float(row[3]), 4),
                        source="pgvector",
                    )
                    for row in rows
                ]
    except Exception:
        return None


def _retrieve_sops_fallback(query: str, top_k: int) -> list[SopCitation]:
    docs = [f"{s['title']} {s['content']}" for s in DEFAULT_SOPS]
    vectorizer = TfidfVectorizer(stop_words="english")
    matrix = vectorizer.fit_transform([query, *docs])
    sims = cosine_similarity(matrix[0:1], matrix[1:])[0]
    ranked = sorted(enumerate(sims), key=lambda pair: pair[1], reverse=True)[:top_k]
    return [
        SopCitation(
            sop_id=DEFAULT_SOPS[idx]["sop_id"],
            title=DEFAULT_SOPS[idx]["title"],
            excerpt=DEFAULT_SOPS[idx]["content"],
            similarity=round(float(sim), 4),
            source="builtin_sop_fallback",
        )
        for idx, sim in ranked
    ]


def _extract_numeric_literals(text: str) -> list[float]:
    return [float(match) for match in _NUMBER_PATTERN.findall(text)]


def _verify_grounded_numbers(
    briefing: str, context_metrics: dict[str, Any], citations: list[SopCitation]
) -> NumericVerificationResult:
    allowed_numbers: list[float] = []
    for val in context_metrics.values():
        if isinstance(val, (int, float)) and not isinstance(val, bool):
            allowed_numbers.append(float(val))
    for cit in citations:
        allowed_numbers.extend(_extract_numeric_literals(cit.excerpt))
        allowed_numbers.extend(_extract_numeric_literals(cit.title))

    found_numbers = _extract_numeric_literals(briefing)
    verified: list[float] = []
    ungrounded: list[float] = []

    for num in found_numbers:
        if any(abs(num - allowed) <= 1e-2 for allowed in allowed_numbers):
            verified.append(num)
        else:
            ungrounded.append(num)

    passed = len(ungrounded) == 0
    return NumericVerificationResult(
        passed=passed,
        verified_numbers=verified,
        ungrounded_numbers=ungrounded,
        policy_action="ALLOW" if passed else "BLOCK_UNGROUNDED_NUMBERS",
    )


def generate_guardrailed_briefing(req: CopilotBriefingRequest) -> CopilotBriefingResponse:
    """Generate a RAG SOP briefing with deterministic numeric grounding verification (FR-5)."""
    citations = _retrieve_sops_from_pgvector(req.query, req.top_k)
    if not citations:
        citations = _retrieve_sops_fallback(req.query, req.top_k)

    metric_parts = [
        f"{k}={v}"
        for k, v in req.context_metrics.items()
        if isinstance(v, (int, float, str)) and not isinstance(v, bool)
    ]
    metrics_summary = ", ".join(metric_parts) if metric_parts else "no numeric metrics provided"

    sop_lines = "; ".join(f"[{c.sop_id}] {c.title}: {c.excerpt}" for c in citations)
    briefing = (
        f"Treasury Briefing for query '{req.query}'. "
        f"Verified metrics: {metrics_summary}. "
        f"Applicable SOP guidance: {sop_lines}"
    )

    verification = _verify_grounded_numbers(briefing, req.context_metrics, citations)
    if not verification.passed:
        briefing = (
            "Guardrail triggered: ungrounded numeric values detected and redacted. "
            f"Refer to verified SOPs: {', '.join(c.sop_id for c in citations)}."
        )

    return CopilotBriefingResponse(
        briefing=briefing,
        citations=citations,
        numeric_verification=verification,
    )
