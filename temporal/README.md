# Temporal durable briefing workflow

When a step fails, Temporal retries it. When the process crashes, the workflow resumes from the last saved step instead of starting over. Temporal calls this durable execution, and it is open source (MIT).

## Process

**Guardrailed RAG briefing** (`generate_guardrailed_briefing`, FR-5) in `ml-workers/app/models.py`.
It retrieves treasury SOP citations, composes a briefing from verified metrics and SOP text,
then checks that every number in the briefing is grounded.

## Activities (numbered)

1. `retrieve_sops_pgvector` -> wraps `_retrieve_sops_from_pgvector(query, top_k)` in
   `ml-workers/app/models.py`. Reads SOP embeddings from PostgreSQL/pgvector over the network.
   Retryable failures: connection timeout, transient database errors, dropped connections.
   Returns `[]` when pgvector is not configured or returns no rows, and the workflow then falls
   back to step 2.
2. `retrieve_sops_fallback` -> wraps `_retrieve_sops_fallback(query, top_k)` in
   `ml-workers/app/models.py`. Ranks the built-in SOP corpus with TF-IDF. Retryable failures:
   tokenizer/vectorizer errors on malformed query payloads.
3. `verify_grounded_numbers` -> wraps `_verify_grounded_numbers(briefing, context_metrics, citations)`
   in `ml-workers/app/models.py`. Retryable failures: unexpected malformed metric or citation
   payloads that make verification raise.

Composing the briefing text and applying the redaction rule are pure and deterministic, so they
run inside `GuardrailedBriefingWorkflow` in `temporal/workflows.py`. All network, database and
file work stays in activities. Each `execute_activity` call uses
`RetryPolicy(maximum_attempts=5)` and a `start_to_close_timeout` above the slowest real run
(the pgvector lookup uses a 2 second connect timeout).

## Files

- `temporal/activities.py` - lazy `@activity.defn` wrappers that import `app.models` inside the
  activity body, so the retry test needs no app dependencies.
- `temporal/workflows.py` - `GuardrailedBriefingWorkflow`, a `@workflow.defn` class whose
  `@workflow.run` method awaits `workflow.execute_activity(activities.step, ...)` per step.
- `temporal/worker.py` - connects a Temporal client and runs a `Worker` polling the task queue,
  with sync activities on a `ThreadPoolExecutor`.
- `temporal/starter.py` - connects a client and starts one briefing workflow.
- `temporal/server.py` - starts a local Temporal dev server on port 7233 with its Web UI on
  http://localhost:8233 and stays running until Ctrl+C or SIGTERM. Development only; workflow
  history is kept in memory and is lost when the server stops.
- `temporal/check.py` - isolated test on an in-process local dev server with stand-in activities.
  It runs the real workflow and asserts completion plus retry behaviour.

## Commands

Run from the repository root. The Python service is `ml-workers`, with its manifest at
`ml-workers/requirements.txt` and its virtual environment at `ml-workers/.venv`:

```powershell
py -m venv ml-workers\.venv
ml-workers\.venv\Scripts\python.exe -m pip install -r ml-workers\requirements.txt
```

Open three terminals in the repository root:

```powershell
# terminal 1: local Temporal server and Web UI at http://localhost:8233
ml-workers\.venv\Scripts\python.exe temporal\server.py

# terminal 2: worker that executes the real activities
ml-workers\.venv\Scripts\python.exe temporal\worker.py

# terminal 3: starter (runs REAL activities)
ml-workers\.venv\Scripts\python.exe temporal\starter.py
```

Isolated retry test (stand-ins only, no database and no app dependencies needed):

```powershell
ml-workers\.venv\Scripts\python.exe -B temporal\check.py
```

## Starter effects and idempotency

`starter.py` starts `GuardrailedBriefingWorkflow` with a sample treasury query and metric values.
That runs the REAL activities: it queries PostgreSQL/pgvector when `DATABASE_URL` is set and
otherwise reads the built-in SOP corpus. It does not write to the database or send messages, but
it is a real workflow execution and should only run against a development server. The workflow
id is `guardrailed-briefing-<uuid>` by default; pass a stable id via `BRIEFING_WORKFLOW_ID` to make
a start idempotent (Temporal rejects a duplicate workflow id on the same queue). Do not put
secrets, hashes or tokens in workflow inputs or results.

## App unchanged

No existing application code was edited. `ml-workers/app/models.py` and the HTTP/gRPC entry
points are unchanged until the workflow is wired into the service. The only existing file
touched is `ml-workers/requirements.txt` (the `temporalio` pin); the root `.gitignore` already
ignores `.venv` and `__pycache__`.

Tutorials: https://learn.temporal.io/getting_started/python/
