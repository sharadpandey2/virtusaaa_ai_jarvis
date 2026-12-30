import hashlib
import json
import math
import os
import re
import urllib.request
from pathlib import Path
from typing import Any

import joblib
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


FEATURE_NAMES = [
    "log_amount",
    "velocity_1h",
    "counterparty_risk",
    "hour_sin",
    "hour_cos",
    "is_off_hours",
    "cross_border",
]
TAIL_FEATURE_INDICES = (0, 1, 2, 5)
TAIL_Z_MIDPOINT = 5.2
TAIL_Z_SLOPE = 1.5


def feature_vector(
    amount: float,
    velocity_1h: float,
    counterparty_risk: float,
    hour_of_day: int,
    cross_border: bool,
) -> list[float]:
    angle = 2.0 * math.pi * hour_of_day / 24.0
    return [
        math.log1p(max(amount, 0.0)),
        float(velocity_1h),
        float(counterparty_risk),
        math.sin(angle),
        math.cos(angle),
        1.0 if (hour_of_day < 6 or hour_of_day >= 21) else 0.0,
        1.0 if cross_border else 0.0,
    ]


def _tx_to_vector(tx: Any) -> list[float]:
    return feature_vector(
        tx.amount,
        tx.velocity_1h,
        tx.counterparty_risk,
        tx.hour_of_day,
        tx.cross_border,
    )


def _baseline_transactions(n: int = 512) -> np.ndarray:
    rng = np.random.default_rng(42)
    amounts = rng.lognormal(mean=8.5, sigma=0.8, size=n)
    velocities = rng.uniform(1.0, 4.0, size=n)
    risks = rng.uniform(0.02, 0.25, size=n)
    hours = rng.integers(8, 19, size=n)
    cross_border = rng.binomial(1, 0.15, size=n)
    angles = 2.0 * math.pi * hours / 24.0
    return np.column_stack(
        [
            np.log1p(amounts),
            velocities,
            risks,
            np.sin(angles),
            np.cos(angles),
            np.zeros(n),
            cross_border,
        ]
    )


def _feature_stats(matrix: np.ndarray) -> dict[str, list[float]]:
    std = matrix.std(axis=0)
    return {
        "mean": [float(v) for v in matrix.mean(axis=0)],
        "std": [float(max(v, 0.05)) for v in std],
    }


class AnomalyDetector:
    """Isolation Forest plus a calibrated univariate tail guard.

    Isolation Forest finds multivariate outliers, but it saturates far outside
    the training range (for example 240k and 2.4M land in the same leaf). The
    tail guard uses the saved training mean/std to keep clear single-feature
    spikes (large amount, high velocity, high risk, off-hours) above threshold.
    """

    def __init__(self, iforest: IsolationForest, feature_stats: dict[str, list[float]]):
        self.iforest = iforest
        self.feature_stats = feature_stats

    def _iforest_risk(self, matrix: np.ndarray) -> np.ndarray:
        raw = self.iforest.decision_function(matrix)
        clamped = np.clip(raw, -20.0, 20.0)
        return 1.0 / (1.0 + np.exp(16.0 * clamped))

    def _tail_risk(self, matrix: np.ndarray) -> np.ndarray:
        mean = np.array(self.feature_stats["mean"], dtype=float)
        std = np.array(self.feature_stats["std"], dtype=float)
        indices = list(TAIL_FEATURE_INDICES)
        z = (matrix[:, indices] - mean[indices]) / std[indices]
        max_z = z.max(axis=1)
        return 1.0 / (1.0 + np.exp(-TAIL_Z_SLOPE * (max_z - TAIL_Z_MIDPOINT)))

    def risk_scores(self, matrix: np.ndarray) -> np.ndarray:
        return np.clip(np.maximum(self._iforest_risk(matrix), self._tail_risk(matrix)), 0.0, 1.0)

    def decision_function(self, matrix: np.ndarray) -> np.ndarray:
        risk = np.clip(self.risk_scores(matrix), 1e-9, 1.0 - 1e-9)
        return -np.log(risk / (1.0 - risk)) / 16.0

    def predict(self, matrix: np.ndarray) -> np.ndarray:
        return np.where(self.risk_scores(matrix) >= 0.5, -1, 1)


def new_anomaly_model(contamination: float = 0.04) -> AnomalyDetector:
    train_matrix = _baseline_transactions()
    iforest = IsolationForest(
        n_estimators=200,
        contamination=contamination,
        random_state=42,
    ).fit(train_matrix)
    return AnomalyDetector(iforest, _feature_stats(train_matrix))


def anomaly_model_path() -> Path:
    configured = os.getenv("ML_ANOMALY_MODEL_PATH")
    if configured:
        return Path(configured)
    return Path(__file__).resolve().parent.parent / "artifacts" / "anomaly_model.joblib"


_cached_model: AnomalyDetector | None = None
_cached_model_mtime: float | None = None


def _load_anomaly_model() -> AnomalyDetector:
    global _cached_model, _cached_model_mtime
    path = anomaly_model_path()
    try:
        mtime = path.stat().st_mtime
    except OSError:
        if _cached_model is None:
            _cached_model = new_anomaly_model()
        return _cached_model
    if _cached_model is None or _cached_model_mtime != mtime:
        loaded = joblib.load(path)
        model = loaded.get("model") if isinstance(loaded, dict) else loaded
        if isinstance(model, IsolationForest):
            stats = loaded.get("feature_stats") if isinstance(loaded, dict) else None
            model = AnomalyDetector(model, stats or _feature_stats(_baseline_transactions()))
        if not isinstance(model, AnomalyDetector):
            raise ValueError(f"Invalid anomaly model artifact: {path}")
        _cached_model = model
        _cached_model_mtime = mtime
    return _cached_model


def detect_anomalies(req: AnomalyPredictRequest) -> AnomalyPredictResponse:
    """Score transactions with the saved Isolation Forest model (FR-2)."""
    tx_matrix = np.array([_tx_to_vector(tx) for tx in req.transactions], dtype=float)
    model = _load_anomaly_model()

    preds = model.predict(tx_matrix)
    scores = model.decision_function(tx_matrix)

    results: list[AnomalyResultItem] = []
    anomaly_count = 0

    for idx, tx in enumerate(req.transactions):
        is_anomaly = bool(preds[idx] == -1)
        if is_anomaly:
            anomaly_count += 1
        raw_score = float(scores[idx])
        # AnomalyDetector.decision_function() already combines the Isolation Forest
        # score and the saved feature-tail guard, and inverts the same logistic curve.
        clamped_score = float(np.clip(raw_score, -20.0, 20.0))
        normalized_risk = float(
            np.clip(1.0 / (1.0 + math.exp(16.0 * clamped_score)), 0.0, 1.0)
        )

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


HUGGINGFACE_BASE_URL = "https://router.huggingface.co/v1"
HUGGINGFACE_DEFAULT_EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
HUGGINGFACE_DEFAULT_LLM_MODEL = "meta-llama/Llama-3.1-8B-Instruct"
EMBEDDING_DIMENSIONS = 384


def _first_env(*names: str) -> str:
    for name in names:
        value = os.getenv(name)
        if value and value.strip():
            return value.strip()
    return ""


def _hf_token() -> str:
    return _first_env("HF_TOKEN", "HUGGINGFACE_API_KEY", "HUGGINGFACE_HUB_TOKEN")


def _hf_base_url() -> str:
    return (_first_env("HUGGINGFACE_BASE_URL", "HF_BASE_URL") or HUGGINGFACE_BASE_URL).rstrip("/")


def _use_hf_llm() -> bool:
    """Hugging Face chat is used when `HF_TOKEN` is set and no OpenAI/LLM key is set.

    `ML_BRIEFING_LLM=off` keeps the template briefing; `ML_BRIEFING_LLM=huggingface`
    forces Hugging Face chat even when another LLM key is present.
    """
    mode = _first_env("ML_BRIEFING_LLM").lower()
    if mode in {"off", "0", "false", "template", "disabled"}:
        return False
    if not _hf_token():
        return False
    if mode in {"on", "1", "true", "huggingface", "hf"}:
        return True
    return not _first_env("LLM_API_KEY", "OPENAI_API_KEY")


def _hf_post(path: str, payload: dict[str, Any], timeout: float = 20.0) -> Any | None:
    token = _hf_token()
    if not token:
        return None
    request = urllib.request.Request(
        f"{_hf_base_url()}{path}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.loads(response.read().decode("utf-8"))
    except Exception:
        return None


def _hf_embedding(text: str) -> list[float] | None:
    model = (
        _first_env("HUGGINGFACE_EMBEDDING_MODEL", "HF_EMBEDDING_MODEL")
        or HUGGINGFACE_DEFAULT_EMBEDDING_MODEL
    )
    payload = _hf_post("/embeddings", {"model": model, "input": text})
    data = payload.get("data") if isinstance(payload, dict) else None
    vector = data[0].get("embedding") if data and isinstance(data[0], dict) else None
    if not isinstance(vector, list) or len(vector) != EMBEDDING_DIMENSIONS:
        return None
    return [float(v) for v in vector]


def _hf_chat_completion(system_prompt: str, user_prompt: str) -> str | None:
    if not _use_hf_llm():
        return None
    model = _first_env("HUGGINGFACE_LLM_MODEL", "HF_LLM_MODEL") or HUGGINGFACE_DEFAULT_LLM_MODEL
    payload = _hf_post(
        "/chat/completions",
        {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.1,
            "max_tokens": 400,
        },
        timeout=30.0,
    )
    choices = payload.get("choices") if isinstance(payload, dict) else None
    first = choices[0] if choices and isinstance(choices[0], dict) else None
    message = first.get("message") if first else None
    content = message.get("content") if isinstance(message, dict) else None
    if isinstance(content, str) and content.strip():
        return content.strip()
    return None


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

        hf_vec = _hf_embedding(query)
        if hf_vec is not None:
            vector = hf_vec
            hf_model = (
                _first_env("HUGGINGFACE_EMBEDDING_MODEL", "HF_EMBEDDING_MODEL")
                or HUGGINGFACE_DEFAULT_EMBEDDING_MODEL
            )
            embedding_model = f"huggingface:{hf_model}:{EMBEDDING_DIMENSIONS}"
        else:
            vector = _deterministic_text_embedding(query)
            embedding_model = f"local-hash-v1:{EMBEDDING_DIMENSIONS}"
        query_vec = "[" + ",".join(str(x) for x in vector) + "]"
        with psycopg.connect(db_url, connect_timeout=2) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT sop_id, title, content, 1 - (embedding <=> %s::vector) AS similarity
                    FROM sop_documents
                    WHERE embedding_model = %s
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s
                    """,
                    (query_vec, embedding_model, query_vec, top_k),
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
    template_briefing = (
        f"Treasury Briefing for query '{req.query}'. "
        f"Verified metrics: {metrics_summary}. "
        f"Applicable SOP guidance: {sop_lines}"
    )
    llm_briefing = _hf_chat_completion(
        "You are a treasury liquidity co-pilot. Answer only with the given verified metrics "
        "and SOP guidance. Do not invent numbers. Use only number values that appear in the "
        "verified metrics or the SOP text.",
        f"Query: {req.query}\nVerified metrics: {metrics_summary}\nApplicable SOPs: {sop_lines}\n"
        "Write a short treasury briefing.",
    )
    briefing = llm_briefing or template_briefing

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
