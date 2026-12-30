"""Run the Temporal durable briefing workflow end to end with one command.

Starts the local Temporal dev server, the Python worker, runs the starter
(real activities, including pgvector when DATABASE_URL is set), prints the
result, then stops the worker and server. Requires the ml-workers venv.
"""
import os, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENV_PY = ROOT / "ml-workers" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
if not VENV_PY.exists():
    VENV_PY = ROOT / "ml-workers" / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")

env = os.environ.copy()
env_file = ROOT / ".env.local"
if env_file.exists():
    for line in env_file.read_text().splitlines():
        if "=" in line and not line.strip().startswith("#"):
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")

procs = []
try:
    server = subprocess.Popen([str(VENV_PY), str(ROOT / "temporal" / "server.py")], cwd=str(ROOT), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    procs.append(server)
    # wait for server ready
    for _ in range(30):
        time.sleep(1)
        if server.poll() is not None:
            print(server.stdout.read())
            raise SystemExit("Temporal server exited early")
        try:
            import socket
            s = socket.create_connection(("127.0.0.1", 7233), timeout=1)
            s.close()
            break
        except OSError:
            continue
    else:
        raise SystemExit("Temporal server did not become ready")

    worker = subprocess.Popen([str(VENV_PY), str(ROOT / "temporal" / "worker.py")], cwd=str(ROOT), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    procs.append(worker)
    time.sleep(8)

    starter = subprocess.run([str(VENV_PY), str(ROOT / "temporal" / "starter.py")], cwd=str(ROOT), env=env, capture_output=True, text=True, timeout=120)
    print("=== starter stdout ===")
    print(starter.stdout)
    if starter.stderr:
        print("=== starter stderr ===")
        print(starter.stderr)
    if starter.returncode != 0:
        raise SystemExit(f"starter exited with code {starter.returncode}")
finally:
    for p in reversed(procs):
        try:
            p.terminate()
            p.wait(timeout=10)
        except Exception:
            p.kill()
