"""Isolated retry test for GuardrailedBriefingWorkflow.

Uses stand-in activities only: no real app imports, no database, no network
calls to app services. Starts a local Temporal dev server in-process.
"""

import asyncio
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from pathlib import Path

try:
    import temporalio  # noqa: F401
except ImportError:
    _root = Path(__file__).resolve().parent.parent
    _venv_dir = None
    _venv_python = None
    for _candidate in (_root / ".venv", _root / "ml-workers" / ".venv"):
        for _exe in (
            _candidate / "Scripts" / "python.exe",
            _candidate / "bin" / "python",
        ):
            if _exe.exists():
                _venv_dir = _candidate
                _venv_python = _exe
                break
        if _venv_python is not None:
            break
    if (
        _venv_python is not None
        and os.path.normcase(os.path.abspath(sys.prefix))
        != os.path.normcase(str(_venv_dir))
    ):
        sys.exit(
            subprocess.call(
                [str(_venv_python), "-B", str(Path(__file__).resolve()), *sys.argv[1:]]
            )
        )
    raise

from temporalio import activity
from temporalio.testing import WorkflowEnvironment
from temporalio.worker import Worker

import workflows

PGVECTOR_ATTEMPTS = 0

STAND_IN_CITATION = {
    "sop_id": "SOP-LIQ-001",
    "title": "Intraday Liquidity Buffer Breach Protocol",
    "excerpt": (
        "When projected p10 balance falls below the 10% intraday buffer or minimum "
        "buffer threshold, treasury ops must initiate intra-day repo drawdown within "
        "15 minutes and notify the liquidity desk."
    ),
    "similarity": 0.99,
    "source": "stand-in",
}


@activity.defn(name="retrieve_sops_pgvector")
def stand_in_retrieve_sops_pgvector(_payload: dict) -> list[dict]:
    global PGVECTOR_ATTEMPTS
    PGVECTOR_ATTEMPTS += 1
    if PGVECTOR_ATTEMPTS == 1:
        raise RuntimeError("simulated transient pgvector connection failure")
    return [STAND_IN_CITATION]


@activity.defn(name="retrieve_sops_fallback")
def stand_in_retrieve_sops_fallback(_payload: dict) -> list[dict]:
    raise AssertionError("fallback must not run when pgvector retrieval succeeds")


@activity.defn(name="verify_grounded_numbers")
def stand_in_verify_grounded_numbers(_payload: dict) -> dict:
    return {
        "passed": True,
        "verified_numbers": [180000.0, 250000.0],
        "ungrounded_numbers": [],
        "policy_action": "ALLOW",
    }


async def main() -> None:
    async with await WorkflowEnvironment.start_local(
        dev_server_download_version="v1.10.1",
        dev_server_startup_timeout=timedelta(minutes=1),
    ) as env:
        with ThreadPoolExecutor(max_workers=4) as activity_executor:
            async with Worker(
                env.client,
                task_queue=workflows.TASK_QUEUE,
                workflows=[workflows.GuardrailedBriefingWorkflow],
                activities=[
                    stand_in_retrieve_sops_pgvector,
                    stand_in_retrieve_sops_fallback,
                    stand_in_verify_grounded_numbers,
                ],
                activity_executor=activity_executor,
            ):
                result = await env.client.execute_workflow(
                    workflows.GuardrailedBriefingWorkflow.run,
                    {
                        "query": "projected p10 balance below the intraday liquidity buffer",
                        "context_metrics": {
                            "projected_p10_balance": 180000.0,
                            "minimum_buffer": 250000.0,
                        },
                        "top_k": 1,
                    },
                    id="check-guardrailed-briefing",
                    task_queue=workflows.TASK_QUEUE,
                )

    assert result["numeric_verification"]["passed"] is True
    assert result["citations"][0]["sop_id"] == "SOP-LIQ-001"
    assert "SOP-LIQ-001" in result["briefing"]
    assert PGVECTOR_ATTEMPTS == 2, f"expected 2 attempts, got {PGVECTOR_ATTEMPTS}"

    print("completion status: completed")
    print(f"retrieve_sops_pgvector attempts: {PGVECTOR_ATTEMPTS}")
    print(f"briefing citations: {[c['sop_id'] for c in result['citations']]}")


if __name__ == "__main__":
    asyncio.run(main())
