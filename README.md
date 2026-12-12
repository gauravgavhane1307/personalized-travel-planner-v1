# Personalized Travel Itinerary Planner

A full-stack personalized travel itinerary planner built with **FastAPI**, **Supabase** (PostgreSQL + Auth + RLS), **Google Gemini AI**, **Unsplash API**, and a **React + Vite** frontend.

## Tech Stack

- **Backend**: Python 3.11+, FastAPI, Pydantic v2, httpx
- **Database & Auth**: Supabase PostgreSQL (with Row Level Security) & Supabase Auth
- **AI Integration**: Google Gemini API (`gemini-3.1-flash-lite`)
- **Images**: Unsplash API
- **Frontend**: React.js + Vite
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
│   │   ├── providers/           # AI provider implementations
│   │   ├── prompts/             # Compact JSON prompt builders
│   │   ├── schemas/             # Pydantic request/response contracts
│   │   └── utils/               # Centralized AppError hierarchy & exception handlers
│   ├── tests/                   # Pytest unit & API test suite
│   ├── requirements.txt
│   └── .env.example
├── database/
│   └── schema.sql
├── frontend/                    # React + Vite application
├── API.md
├── ARCHITECTURE.md
├── SETUP.md
└── README.md

## Quick Start

See [SETUP.md](SETUP.md) for local setup, Supabase schema initialization, environment variable configuration, and running tests.

## AI Provider

The application currently uses Google Gemini for AI-powered itinerary generation.

The API key must be configured securely as an environment variable. Never commit your actual API keys or `.env` files to Git.