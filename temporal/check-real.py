"""Integration test for the Temporal durable briefing workflow (real activities).

Starts a local Temporal dev server and worker, runs the starter with the real
pgvector/LLM activities, and asserts the workflow completes with a briefing.
Run with the ml-workers venv: python temporal/check-real.py
"""
import subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
result = subprocess.run([sys.executable, str(ROOT / "temporal" / "run_all.py")], cwd=str(ROOT), capture_output=True, text=True, timeout=180)
print(result.stdout)
if result.stderr:
    print(result.stderr, file=sys.stderr)
if result.returncode != 0:
    print("FAIL: run_all exited", result.returncode)
    sys.exit(1)
if "Treasury Briefing" not in result.stdout:
    print("FAIL: expected 'Treasury Briefing' in output")
    sys.exit(1)
print("PASS: real Temporal workflow completed")
