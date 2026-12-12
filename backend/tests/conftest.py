"""Shared pytest fixtures with mocked environment settings (no real API keys needed)."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ensure backend/ is importable regardless of pytest working directory
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import Settings
from app.main import create_app


@pytest.fixture()
def test_settings() -> Settings:
    return Settings(
        environment="test",
        debug=True,
        supabase_url="https://example.supabase.co",
        supabase_anon_key="test-anon-key",
        supabase_service_role_key="test-service-role-key",
        ai_provider="groq",
        groq_api_key="test-groq-key",
        groq_model="llama-3.1-8b-instant",
        ai_max_output_tokens=900,
        unsplash_access_key="test-unsplash-key",
        frontend_url="http://localhost:5173",
        cors_origins="http://localhost:5173",
    )


@pytest.fixture()
def client(test_settings: Settings) -> TestClient:
    app = create_app(settings=test_settings)
    return TestClient(app)
