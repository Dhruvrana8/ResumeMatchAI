# ResumeMatchAI Backend

FastAPI service for ResumeMatchAI. It provides JWT authentication and LLM-based resume analysis. For the full project, see the [root README](../README.md).

## Requirements

- Python 3.12 and [`uv`](https://docs.astral.sh/uv/)
- PostgreSQL
- [llama.cpp](https://github.com/ggml-org/llama.cpp) (`llama-server`) and a chat model in GGUF format, for `resume_ats` mode
- A Hugging Face token with access to `meta-llama/Llama-3.2-3B-Instruct`, for `resume_vs_jd` mode

## Setup

Create the database. The app connects to it at startup and creates its tables.

```bash
createdb resumematch_db
```

Start the two model servers, each in its own terminal. Only `resume_ats` mode uses them.

```bash
llama-server -m <chat-model>.gguf -c 16384 -np 1 --port 8080
llama-server -hf CompendiumLabs/bge-small-en-v1.5-gguf:Q8_0 --embedding --port 8081
```

Install the dependencies and start the API:

```bash
uv sync
uv run uvicorn main:app --reload --port 8000
```

Interactive API docs are at `http://localhost:8000/docs`.

## Configuration

Set these variables in the environment or in `backend/.env`. Do not commit `.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://localhost/resumematch_db` | PostgreSQL connection |
| `SECRET_KEY` | insecure placeholder | Signs JWTs. **Always set this in a real deployment.** |
| `ALGORITHM` | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh token lifetime |
| `FRONTEND_URL` | `http://localhost:3000` | Allowed CORS origin |
| `LLAMA_CPP_URL` | `http://localhost:8080` | Chat model server |
| `LLAMA_CPP_EMBEDDING_URL` | `http://localhost:8081` | Embedding model server |
| `LLAMA_CPP_TIMEOUT` | `300` | llama.cpp timeout in seconds |
| `HUGGING_FACE_API` | none | Hugging Face token for `resume_vs_jd` mode |

## API

| Method | Path | Input | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | none | API name, status and version |
| `GET` | `/health` | none | Health check |
| `POST` | `/auth/signup` | JSON: `name`, `email`, `password` | Create a user |
| `POST` | `/auth/login` | JSON: `email`, `password` | Get access and refresh tokens |
| `POST` | `/auth/refresh` | Query parameter: `refresh_token` | Get new tokens |
| `GET` | `/auth/me` | Bearer access token | Current user |
| `POST` | `/auth/logout` | none | Returns a message. The client must delete its tokens. |
| `POST` | `/ats_score/analyze` | Form data | Analyze a resume |
| `POST` | `/ats_score/analyze/stream` | Form data | Same analysis, with progress events |

Passwords need at least 8 characters, with at least one letter and one digit. The analysis routes do not require authentication.

### Resume analysis

Both analysis routes take these form fields:

| Field | Required | Value |
| --- | --- | --- |
| `file` | Yes | The resume |
| `mode` | No | `resume_ats` (default) or `resume_vs_jd` |
| `job_description` | Only for `resume_vs_jd` | Job description text |

```bash
curl -N http://localhost:8000/ats_score/analyze/stream \
  -F "file=@resume.pdf" \
  -F "mode=resume_ats"
```

The stream route sends newline-delimited JSON:

- `stage`: a step has started.
- `ping`: sent when there is no other event for 10 seconds.
- `result` or `error`: always the last event. The HTTP status is already 200 by then, so `error` carries its own `status` and `detail`.

## How analysis works

### `resume_ats`

Accepts text-based PDFs of up to 5 MB, 10 pages and 30,000 characters. The resume is not stored.

1. `resume_pdf.py` validates the PDF and extracts its text and links.
2. `sections.py` splits the text into chunks and labels each one by its heading, by contact details, or by embedding similarity.
3. `llama_gateway.py` sends every chunk to the chat model. The output is constrained to a JSON schema.
4. `controller.py` drops skills, keywords and profile links that are not in the resume text.
5. `scoring.py` calculates the score out of 100.

| Source | Item | Points |
| --- | --- | --- |
| Code checks | Contact details | 10 |
| Code checks | Standard sections | 20 |
| Code checks | Measurable results | 15 |
| Code checks | Skill keywords | 10 |
| Code checks | Length | 5 |
| LLM ratings | Achievement impact | 10 |
| LLM ratings | Writing clarity | 10 |
| LLM ratings | Skills backed by evidence | 10 |
| LLM ratings | Experience detail | 10 |

### `resume_vs_jd`

Accepts PDF, DOCX and TXT files. `llm.py` loads `meta-llama/Llama-3.2-3B-Instruct` through Transformers on the first request and runs it on CUDA, MPS or CPU. The first request is slow because it may download the model. The prompt uses the first 10,000 characters of the resume and the first 5,000 of the job description.

The model's output is not constrained to a schema. `utils.py` extracts the JSON from it, and the request fails if that is not possible.

## Project structure

```
backend/
├── main.py          # App, CORS and routers
├── database.py      # SQLAlchemy engine and session
├── models.py        # User and Document tables
├── exceptions.py    # Shared HTTP errors
├── auth/            # Signup, login and JWT handling
├── ats_score/       # Resume analysis, scoring and progress events
├── upload/          # S3 document upload (disabled)
└── tests/           # ATS scoring and progress stream tests
```

## S3 upload (disabled)

The `/upload` routes are not served. To enable them:

1. Set `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `S3_BUCKET_NAME`. The app does not start without them once upload is enabled. `AWS_REGION` defaults to `us-east-1`.
2. Uncomment the `upload_router` import and `include_router` lines in `main.py`.

## Development

Run the tests. They use a fake LLM, so the model servers are not needed.

```bash
uv run pytest
```

Add packages with `uv add <package>`. The PostgreSQL driver is `psycopg[binary]` (psycopg 3). Do not add `psycopg2`.
