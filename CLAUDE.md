# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo shape

This repo contains **two independent applications** that are not built or deployed together.

- `backend/` — FastAPI API (auth, S3 document upload, LLM-based ATS scoring). This is what `frontend/` talks to.
- `frontend/` — Next.js 16 app (App Router) that consumes `backend/`.

## Commands

### backend (FastAPI, Python 3.12, `uv`)

```bash
cd backend
uv sync                                    # installs from pyproject.toml/uv.lock
uv run uvicorn main:app --reload --port 8000
```

Use `uv` only (no pip). `pyproject.toml`/`uv.lock` are the source of truth; add packages with `uv add <pkg>`. `requirements.txt` is kept in sync as a flat list — if it changes, re-import it with `uv add -r requirements.txt`. The Postgres driver is `psycopg[binary]` (psycopg 3): SQLAlchemy 2.1 maps a plain `postgresql://` URL (the default in `database.py`) to psycopg 3, not psycopg2. Don't add plain `psycopg2` — it fails to build without `pg_config`.

`uv run pytest` runs the resume ATS and progress-stream tests (`tests/`), which fake the LLM. The rest of the backend has no tests.

The resume ATS score needs two local llama.cpp servers:

```bash
llama-server -m <chat-model>.gguf -c 16384 -np 1 --port 8080
llama-server -hf CompendiumLabs/bge-small-en-v1.5-gguf:Q8_0 --embedding --port 8081
```

Override with `LLAMA_CPP_URL`, `LLAMA_CPP_EMBEDDING_URL` and `LLAMA_CPP_TIMEOUT` (seconds, default 300).

### frontend (Next.js 16, React 19)

```bash
cd frontend
pnpm install    # pnpm-lock.yaml is present; a stray yarn.lock also exists — prefer pnpm
pnpm dev        # http://localhost:3000
pnpm build
pnpm lint       # needs eslint, which is not installed or configured yet
pnpm test       # node --test on tests/*.test.mjs (lib/ logic, no extra packages)
```

Set `NEXT_PUBLIC_API_URL` to point at the backend (defaults to `http://localhost:8000`, see `lib/api.ts`).

## Architecture

### backend

Feature-package layout: `auth/`, `upload/`, `ats_score/`, each with `routes.py` + `schemas.py` (+ `utils.py`). Shared pieces live at the package root: `database.py` (SQLAlchemy engine/session, `DATABASE_URL` env, `Base`), `models.py` (`User`, `Document`), `exceptions.py` (custom `HTTPException` subclasses used instead of raising `HTTPException` inline in most routes — follow this pattern for new user/auth/ATS errors).

- **auth**: JWT access+refresh tokens (`auth/utils.py`). Passwords are SHA-256 pre-hashed before bcrypt (`_prepare_password`) specifically to dodge bcrypt's 72-byte input limit — don't "simplify" this away. `SECRET_KEY`/`ALGORITHM`/token TTLs come from env vars with insecure defaults; real deployments must override `SECRET_KEY`.
- **upload** (**currently disabled**: the router import/include in `main.py` is commented out, so the app runs without S3 and `/upload/*` is not served; uncomment both lines to re-enable): `upload/s3_service.py` is a singleton (`s3_service`) instantiated at import time and raises immediately if `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`/`S3_BUCKET_NAME` aren't set — importing this module without S3 env configured will crash the app at startup. Validates extension + content-type + 10MB size cap before upload; documents are tracked in Postgres (`Document` model) with the S3 key, and presigned URLs are generated on read.
- **ats_score, `resume_ats` mode** (PDF only, nothing stored): `controller.py` runs `resume_pdf.py` (text) → `sections.py` (chunk, then label by heading or embedding) → `llama_gateway.py` (all llama.cpp calls, output constrained to the `LLMResumeAnalysis` schema) → `scoring.py` (60 points from code checks, 40 from LLM ratings). Every chunk goes to the LLM; embeddings only label chunks whose heading is not recognised. Terms the LLM lists that are absent from the resume text are dropped before scoring.
- **ats_score progress**: the UI calls `POST /ats_score/analyze/stream`, which runs the same analysis as `/analyze` and sends newline-delimited JSON (`stage`, `ping`, then one `result` or `error`). `progress.py` owns the `Stage` ids and the stream. The LLM call is itself streamed, and `OUTPUT_STAGES` in `controller.py` turns schema keys appearing in its output into stages, so reordering `LLMResumeAnalysis` fields affects them. Add a stage in `Stage`, `frontend/components/landing/analysis-stages.ts` and `strings.ts`. Blocking work must run in a threadpool, or events and heartbeats stall.
- **ats_score, `resume_vs_jd` mode** (older flow): `ats_score/llm.py` lazily loads `meta-llama/Llama-3.2-3B-Instruct` via `transformers.pipeline` (gated HF model, needs `HUGGING_FACE_API`) and picks device (cuda/mps/cpu) at runtime. `ats_score/utils.py` builds the prompt and then has to recover JSON from the raw model output via a hand-rolled brace-matching parser (`extract_json`/`fix_json_str`) since the LLM doesn't reliably emit clean JSON — expect this parsing step to be fragile and a common source of bugs when changing prompts.

### frontend

Two different patterns coexist for calling the backend — know which one a given feature uses before adding to it:

1. **`lib/api.ts`** — an `ApiClient` on `axios` (`fetch` cannot report upload progress) and `NEXT_PUBLIC_API_URL`. Used by the resume-analysis flow (`ats_score/analyze`).
2. **`frontend/workflow/<feature>/<action>/`** — a controller/gateway/types split (`controller.ts` = business logic, `api_gateway.ts` = the actual `axios` call, `*.types.ts`) imported via the `@/workflow/...` path alias. Used by auth (e.g. `workflow/auth/login/`). Note `api_gateway.ts` hardcodes `baseURL: "http://localhost:8000"` rather than reading `NEXT_PUBLIC_API_URL` — inconsistent with `lib/api.ts`.

Long operations: `lib/progress.ts` (reducer) + `components/progress/OperationProgress.tsx`. Only real events move it: a percentage for the upload, an indeterminate bar with stages after that. `hooks/use-resume-analysis.ts` shows how to wire one up.

PDF report: `lib/report/` builds it in the browser with `pdfmake`, loaded on click. `report-document.ts` returns plain data, so tests need no rendering. Keep its sections in step with `AtsScoreResults.tsx` and `JobMatchResults.tsx`.

Links from resumes or LLM output are untrusted. Build every href with `lib/links.ts` and render with `components/links/` (`ContactValue` for a known field, `LinkedText` for running text, `TextLink` for a fixed URL). Use `next/link` for internal routes.

**Design system:** read `frontend/DESIGN_SYSTEM.md` before any UI work. All colours, radii, shadows and type styles are tokens in `app/globals.css` with light and dark values; components never hardcode a colour or check which theme is active. Themes are managed by `next-themes` (`components/theme-provider.tsx`).

UI components under `components/ui/` are shadcn/Radix primitives; `components.json` configures shadcn generation. App routes: `app/login`, `app/signup`, `app/dashboard`.
