"""Starts one guardrailed briefing workflow on a local Temporal server.

WARNING: this runs the REAL activities (database/pgvector lookup when
DATABASE_URL is set, otherwise the built-in SOP corpus).
"""

import asyncio
import os
import subprocess
import sys
import uuid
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

SERVICE_ROOT = str(Path(__file__).resolve().parent.parent / "ml-workers")
if SERVICE_ROOT not in sys.path:
    sys.path.append(SERVICE_ROOT)

from temporalio.client import Client
from temporalio.envconfig import ClientConfig

import workflows

BRIEFING_REQUEST = {
    "query": "projected p10 balance below the intraday liquidity buffer threshold",
    "context_metrics": {
        "projected_p10_balance": 180000.0,
        "minimum_buffer": 250000.0,
        "breach_probability": 0.42,
    },
    "top_k": 3,
}


async def main() -> None:
    config = ClientConfig.load_client_connect_config()
    config.setdefault("target_host", "localhost:7233")
    client = await Client.connect(**config)
    workflow_id = os.getenv("BRIEFING_WORKFLOW_ID") or f"guardrailed-briefing-{uuid.uuid4()}"
    result = await client.execute_workflow(
        workflows.GuardrailedBriefingWorkflow.run,
        BRIEFING_REQUEST,
        id=workflow_id,
        task_queue=workflows.TASK_QUEUE,
    )
    print(f"Workflow {workflow_id} completed")
    print(result["briefing"])
    print(f"citations: {[c['sop_id'] for c in result['citations']]}")
    print(f"numeric verification: {result['numeric_verification']['policy_action']}")


if __name__ == "__main__":
    asyncio.run(main())
