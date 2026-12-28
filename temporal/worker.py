"""Temporal worker for the ml-workers guardrailed briefing workflow."""

import asyncio
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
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
from temporalio.worker import Worker

import activities
import workflows


async def main() -> None:
    config = ClientConfig.load_client_connect_config()
    config.setdefault("target_host", "localhost:7233")
    client = await Client.connect(**config)
    with ThreadPoolExecutor(max_workers=8) as activity_executor:
        worker = Worker(
            client,
            task_queue=workflows.TASK_QUEUE,
            workflows=[workflows.GuardrailedBriefingWorkflow],
            activities=activities.ACTIVITIES,
            activity_executor=activity_executor,
        )
        print(f"Worker polling task queue {workflows.TASK_QUEUE}")
        await worker.run()


if __name__ == "__main__":
    asyncio.run(main())
