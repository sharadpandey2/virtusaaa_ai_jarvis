"""Local Temporal dev server with Web UI. Development only.

Workflow history is kept in memory and is lost when the server stops.
"""

import asyncio
import os
import signal
import subprocess
import sys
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

from temporalio.testing import WorkflowEnvironment


def _stop_on_sigterm(_signum: int, _frame: object) -> None:
    raise KeyboardInterrupt


async def main() -> None:
    env = await WorkflowEnvironment.start_local(
        dev_server_download_version="v1.10.1",
        dev_server_startup_timeout=timedelta(minutes=1),
        port=7233,
        ui=True,
        ui_port=8233,
    )
    try:
        print("Temporal Web UI: http://localhost:8233", flush=True)
        await asyncio.Event().wait()
    finally:
        await env.shutdown()


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, _stop_on_sigterm)
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
