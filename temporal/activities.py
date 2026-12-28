"""Temporal activities wrapping the ml-workers guardrailed briefing functions.

Each activity imports app.models inside its body, so the retry test can run
with stand-in activities and no app dependencies installed.
"""

from temporalio import activity


@activity.defn(name="retrieve_sops_pgvector")
def retrieve_sops_pgvector(payload: dict) -> list[dict]:
    from app.models import _retrieve_sops_from_pgvector

    citations = _retrieve_sops_from_pgvector(payload["query"], int(payload.get("top_k", 3)))
    if not citations:
        return []
    return [citation.model_dump() for citation in citations]


@activity.defn(name="retrieve_sops_fallback")
def retrieve_sops_fallback(payload: dict) -> list[dict]:
    from app.models import _retrieve_sops_fallback

    citations = _retrieve_sops_fallback(payload["query"], int(payload.get("top_k", 3)))
    return [citation.model_dump() for citation in citations]


@activity.defn(name="verify_grounded_numbers")
def verify_grounded_numbers(payload: dict) -> dict:
    from app.models import _verify_grounded_numbers
    from app.schemas import SopCitation

    citations = [SopCitation(**item) for item in payload["citations"]]
    result = _verify_grounded_numbers(
        payload["briefing"], payload["context_metrics"], citations
    )
    return result.model_dump()


ACTIVITIES = [
    retrieve_sops_pgvector,
    retrieve_sops_fallback,
    verify_grounded_numbers,
]
