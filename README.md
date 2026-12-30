# ResumeMatchAI — ATS Resume Scanner

<div align="center">
  <img src="https://img.shields.io/badge/FastAPI-Python%203.12-009688.svg" alt="FastAPI">
  <img src="https://img.shields.io/badge/Next.js-16-black.svg" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19-blue.svg" alt="React">
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License">
</div>

## 🎯 Overview

**ResumeMatchAI** scores a resume for ATS (applicant tracking system) compatibility and suggests improvements. It can also compare a resume with a job description. The language models run locally.

### ✨ Key Features

- **📊 Resume ATS score**: a score out of 100 with a breakdown, strengths, improvements and the extracted profile. 60 points come from code checks and 40 from LLM ratings.
- **🎯 Resume vs job description**: a match score with matched and missing keywords.
- **⏳ Live progress**: the backend streams each analysis stage to the UI as it happens.
- **🔐 Authentication API**: signup, login, refresh and logout with JWT access and refresh tokens.
- **🌗 Web UI**: Next.js App Router frontend with light and dark themes.

The score is an estimate. It does not guarantee selection by an employer.

### 🚧 Current Limitations

- The auth screens are not fully connected. The signup form does not call the API, and the login form shows an error even when the API accepts the login.
- The dashboard shows placeholder data.
- Resume storage in S3 is disabled. The `/upload` routes are commented out in `backend/main.py`, and analyzed resumes are not stored.
- The "Create Resume" mode is not available yet.

## 🏗️ Repo Structure

This repo contains **two independent applications**:

```
ResumeMatchAI/
├── backend/     # FastAPI API: auth, ATS scoring, S3 upload (disabled)
└── frontend/    # Next.js 16 app that uses the backend
```

## 🚀 Quick Start

### Prerequisites

- Python 3.12 and [`uv`](https://docs.astral.sh/uv/)
- Node.js and [`pnpm`](https://pnpm.io/)
- PostgreSQL
- [llama.cpp](https://github.com/ggml-org/llama.cpp) (`llama-server`) and a chat model in GGUF format, for the resume ATS score
- A Hugging Face token with access to `meta-llama/Llama-3.2-3B-Instruct`, for the job description comparison

### 1. Database

The backend connects to PostgreSQL at startup and creates its tables.

```bash
createdb resumematch_db
```

### 2. Model servers

The resume ATS score needs two local llama.cpp servers. Run each one in its own terminal:

```bash
llama-server -m <chat-model>.gguf -c 16384 -np 1 --port 8080
llama-server -hf CompendiumLabs/bge-small-en-v1.5-gguf:Q8_0 --embedding --port 8081
```

The job description comparison does not use these servers. It downloads and loads its Llama model through Transformers on first use.

### 3. Backend

```bash
cd backend
uv sync
uv run uvicorn main:app --reload --port 8000
```

Interactive API docs are at `http://localhost:8000/docs`.

### 4. Frontend

```bash
cd frontend
pnpm install
pnpm dev        # http://localhost:3000
```

## ⚙️ Configuration

The backend reads these variables from the environment or from `backend/.env`:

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
| `HUGGING_FACE_API` | none | Hugging Face token for the job description comparison |

S3 upload also needs `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `S3_BUCKET_NAME` once it is re-enabled. `AWS_REGION` defaults to `us-east-1`.

The frontend reads `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`) for resume analysis. The login request always uses `http://localhost:8000`.

## 📋 How It Works

1. **Choose a mode** on the home page: resume ATS score, or resume vs job description. No account is needed.
2. **Upload a resume** as a PDF of up to 5 MB. The ATS score accepts up to 10 pages.
3. **Follow the progress** while the backend extracts the text and the model analyzes it.
4. **Review the results** on the same page.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/ats_score/analyze` | Analyze a resume and return the result |
| `POST` | `/ats_score/analyze/stream` | Same analysis, with progress as newline-delimited JSON |
| `POST` | `/auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/logout` | Account and token management |
| `GET` | `/auth/me` | Current user |
| `GET` | `/health` | Health check |

Both analysis routes take form data: `file`, `mode` (`resume_ats` or `resume_vs_jd`) and `job_description` (required for `resume_vs_jd`).

## 🧪 Tests

```bash
cd backend && uv run pytest     # ATS scoring and progress stream, with a fake LLM
cd frontend && pnpm test        # link and progress logic
```

## 🛠️ Technology Stack

- **Backend**: FastAPI, SQLAlchemy, PostgreSQL, pdfplumber, llama.cpp, Transformers (Llama 3.2 3B Instruct)
- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/Radix UI

See [`frontend/DESIGN_SYSTEM.md`](frontend/DESIGN_SYSTEM.md) before changing the UI.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
