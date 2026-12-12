# Setup Guide

## 1. Prerequisites

- Python 3.11+
- A Supabase project (URL, `anon` key, and `service_role` key)
- A Groq API key (default AI provider)
- An Unsplash Developer Access Key (optional for basic trip storage, required for `/api/images/search` and cover images)

## 2. Database Setup (Supabase)

1. Open your Supabase project's **SQL Editor**.
2. Copy and run the contents of `database/schema.sql`.
3. Verify that all six tables (`profiles`, `trips`, `itineraries`, `saved_places`, `recommendation_history`, `trip_shares`), triggers (`on_auth_user_created`), and RLS policies are active.

## 3. Backend Installation

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

## 4. Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in your credentials (never commit `backend/.env`):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Yes | `""` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | `""` | Public anon key used for user-scoped queries and token verification |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | `""` | Server-only key used for `get_shared_trip_by_token` RPC lookups |
| `AI_PROVIDER` | Yes | `groq` | Active LLM provider: `groq`, `huggingface`, or `ollama` |
| `GROQ_API_KEY` | When `groq` | `""` | Groq API key |
| `GROQ_MODEL` | No | `llama-3.1-8b-instant` | Groq chat model name |
| `AI_MAX_OUTPUT_TOKENS` | No | `900` | Max completion tokens (Groq enforces `< 1000` by default, capped at `950`) |
| `AI_TEMPERATURE` | No | `0.4` | Sampling temperature |
| `AI_TIMEOUT_SECONDS` | No | `30.0` | HTTP request timeout for AI providers |
| `HUGGINGFACE_API_KEY` | When `huggingface` | `""` | Hugging Face Inference API token |
| `HUGGINGFACE_MODEL` | No | `mistralai/Mistral-7B-Instruct-v0.3` | Hugging Face model ID |
| `OLLAMA_BASE_URL` | When `ollama` | `http://localhost:11434` | Local Ollama server base URL |
| `OLLAMA_MODEL` | No | `llama3.1` | Local Ollama model name |
| `UNSPLASH_ACCESS_KEY` | Recommended | `""` | Unsplash API Access Key (`Client-ID`) |
| `FRONTEND_URL` | No | `http://localhost:5173` | Frontend origin used for CORS and generated share URLs |
| `CORS_ORIGINS` | No | `http://localhost:5173` | Comma-separated list of allowed CORS origins |
| `ENVIRONMENT` | No | `development` | `development`, `staging`, `production`, or `test` |
| `DEBUG` | No | `true` | FastAPI debug flag |
| `LOG_LEVEL` | No | `INFO` | Python logging level |

## 5. Running the Backend Server

From `backend/`:

```bash
uvicorn app.main:app --reload --port 8000
```

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## 6. Running Tests

From `backend/`:

```bash
pytest
```

All tests mock Supabase, AI providers, and Unsplash calls, so no real API keys are required.
