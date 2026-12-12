# Backend & Database Architecture

## 1. Layered Backend Design

The backend is organized into clean, single-responsibility layers inside `backend/app/`:

1. **Application & Configuration (`main.py`, `config.py`)**:
   - Loads typed environment configuration via `pydantic-settings`.
   - Configures CORS, structured logging, Swagger/OpenAPI docs, and centralized exception handlers.
2. **Authentication & Authorization (`auth.py`)**:
   - Extracts `Authorization: Bearer <token>` headers and verifies tokens directly against Supabase Auth.
   - Attaches per-request `AuthenticatedUser` objects containing the user's JWT so user tokens are never stored in a shared mutable client.
   - Enforces ownership via `ensure_resource_owner()` in addition to database Row Level Security.
3. **Routes (`routes/`)**:
   - Thin HTTP handlers responsible for request parsing, dependency injection, and response serialization (`auth`, `trips`, `recommendations`, `saved_places`, `images`, `sharing`).
4. **Services (`services/`)**:
   - `DatabaseService`: Separates stateless `anon_client`, isolated per-request `get_user_client(access_token)`, and server-only `get_service_client()` (used solely for token-scoped shared trip lookups).
   - `AIService`: Coordinates structured JSON generation using compact prompts and strict Pydantic validation.
   - `RouteOptimizerService`: Clusters daily activities by neighborhood/area (and coordinates when present) to reduce backtracking, assigns practical morning/afternoon/evening schedules, and clearly marks travel times as heuristic (`is_live_routing=False`).
   - `TripService`: Orchestrates trip generation, CRUD, and secure `secrets.token_urlsafe` share links.
   - `HistoryService`: Persists and lists `recommendation_history`.
   - `ImageService`: Queries Unsplash API with attribution metadata.
5. **AI Providers (`providers/`) & Prompts (`prompts/`)**:
   - `LLMProvider` defines the async `generate()` contract.
   - `create_ai_provider()` lazily imports only the provider selected by `AI_PROVIDER` (`groq` by default, `huggingface`, or `ollama`).
   - `GroqProvider` caps default output tokens below 1000 (`<= 950`), ensures the word `JSON` is present when JSON mode is enabled, detects truncated completions (`finish_reason == "length"` or incomplete JSON), validates JSON, and fails fast on HTTP `429` without retry loops.

## 2. Supabase PostgreSQL Schema (`database/schema.sql`)

Six tables with UUID primary keys, `created_at`/`updated_at` triggers, JSONB columns, indexes, and strict RLS policies:

- `profiles`: Auto-populated via `on_auth_user_created` trigger on `auth.users`.
- `trips`: Owned by `user_id` (`auth.users.id`).
- `itineraries`: Belongs to `trips` (`ON DELETE CASCADE`); RLS enforces parent trip ownership.
- `saved_places`: User-bookmarked places (`trip_id` optional `ON DELETE SET NULL`).
- `recommendation_history`: Stores user recommendation queries, results, and provider/model metadata.
- `trip_shares`: Manages share tokens (`share_token UNIQUE`), expiration, and view counts. Public reads are exposed only for a specific active token through the `get_shared_trip_by_token(TEXT)` `SECURITY DEFINER` function.
