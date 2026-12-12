# Personalized Travel Itinerary Planner

A full-stack personalized travel itinerary planner built with **FastAPI**, **Supabase** (PostgreSQL + Auth + RLS), **Groq AI** (with pluggable provider support), **Unsplash API**, and a **React + Vite** frontend.

## Tech Stack

- **Backend**: Python 3.11+, FastAPI, Pydantic v2, httpx
- **Database & Auth**: Supabase PostgreSQL (with Row Level Security) & Supabase Auth
- **AI Integration**: Groq (default), Hugging Face Inference API, Ollama (local)
- **Images**: Unsplash API
- **Frontend**: React.js + Vite (planned)
- **Deployment**: Render (Backend), Vercel (Frontend)

## Repository Structure

```text
Personalized-Travel-Planner-New/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entrypoint, CORS, logging, router registration
│   │   ├── config.py            # Environment-backed Pydantic Settings
│   │   ├── auth.py              # Supabase Bearer token verification & ownership checks
│   │   ├── routes/              # Modular API routers
│   │   ├── services/            # Database, AI, trip, history, route optimizer, Unsplash
│   │   ├── providers/           # Abstract LLMProvider + Groq/HuggingFace/Ollama
│   │   ├── prompts/             # Compact JSON prompt builders
│   │   ├── schemas/             # Pydantic request/response contracts
│   │   └── utils/               # Centralized AppError hierarchy & exception handlers
│   ├── tests/                   # Pytest unit & API test suite (mocked external services)
│   ├── requirements.txt
│   └── .env.example
├── database/
│   └── schema.sql               # Supabase tables, indexes, triggers, and RLS policies
├── frontend/                    # React + Vite workspace
├── API.md
├── ARCHITECTURE.md
├── SETUP.md
└── README.md
```

## Quick Start

See [SETUP.md](SETUP.md) for local setup, Supabase schema initialization, environment variable configuration, and running tests.
