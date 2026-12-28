"""Durable workflow for the ml-workers guardrailed RAG briefing (FR-5)."""

from datetime import timedelta
from typing import Any

from temporalio import workflow
from temporalio.common import RetryPolicy

with workflow.unsafe.imports_passed_through():
    import activities

TASK_QUEUE = "ml-workers-briefing"
RETRY_POLICY = RetryPolicy(maximum_attempts=5)
ACTIVITY_TIMEOUT = timedelta(seconds=30)


def _compose_briefing(
    query: str, context_metrics: dict[str, Any], citations: list[dict]
) -> str:
    metric_parts = [
        f"{key}={value}"
        for key, value in context_metrics.items()
        if isinstance(value, (int, float, str)) and not isinstance(value, bool)
    ]
    metrics_summary = (
        ", ".join(metric_parts) if metric_parts else "no numeric metrics provided"
    )
    sop_lines = "; ".join(
        f"[{citation['sop_id']}] {citation['title']}: {citation['excerpt']}"
        for citation in citations
    )
    return (
        f"Treasury Briefing for query '{query}'. "
        f"Verified metrics: {metrics_summary}. "
        f"Applicable SOP guidance: {sop_lines}"
    )


@workflow.defn
class GuardrailedBriefingWorkflow:
    @workflow.run
    async def run(self, request: dict) -> dict:
        query = str(request["query"])
        context_metrics = request.get("context_metrics") or {}
        top_k = int(request.get("top_k", 3))

        citations = await workflow.execute_activity(
            activities.retrieve_sops_pgvector,
            {"query": query, "top_k": top_k},
            start_to_close_timeout=ACTIVITY_TIMEOUT,
            retry_policy=RETRY_POLICY,
        )
        if not citations:
            citations = await workflow.execute_activity(
                activities.retrieve_sops_fallback,
                {"query": query, "top_k": top_k},
                start_to_close_timeout=ACTIVITY_TIMEOUT,
                retry_policy=RETRY_POLICY,
            )

        briefing = _compose_briefing(query, context_metrics, citations)
        verification = await workflow.execute_activity(
            activities.verify_grounded_numbers,
            {
                "briefing": briefing,
                "context_metrics": context_metrics,
                "citations": citations,
            },
            start_to_close_timeout=ACTIVITY_TIMEOUT,
            retry_policy=RETRY_POLICY,
        )
        if not verification["passed"]:
            briefing = (
                "Guardrail triggered: ungrounded numeric values detected and redacted. "
                f"Refer to verified SOPs: {', '.join(c['sop_id'] for c in citations)}."
            )
        return {
            "briefing": briefing,
            "citations": citations,
            "numeric_verification": verification,
        }
