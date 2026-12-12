"""Reusable Supabase database service with isolated per-user clients and admin support."""

import asyncio
import logging
from functools import lru_cache
from typing import Any

from app.config import Settings, get_settings
from app.utils.errors import ConfigurationError, ExternalServiceError, NotFoundError

logger = logging.getLogger(__name__)


class DatabaseService:
    """Thread-safe Supabase wrapper separating anon, user-scoped, and service-role clients."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._anon_client: Any = None
        self._service_client: Any = None

    def _require_supabase_config(self, require_service_role: bool = False) -> None:
        if not self.settings.supabase_url or not self.settings.supabase_anon_key:
            raise ConfigurationError(
                "Supabase URL and anon key must be configured in environment variables."
            )
        if require_service_role and not self.settings.supabase_service_role_key:
            raise ConfigurationError(
                "Supabase service role key must be configured for server-only operations."
            )

    @staticmethod
    def _import_supabase_factory() -> tuple[Any, Any]:
        try:
            from supabase import ClientOptions, create_client
        except ImportError as exc:
            raise ConfigurationError(
                "The 'supabase' Python package is not installed. Run pip install -r requirements.txt."
            ) from exc
        return create_client, ClientOptions

    def get_anon_client(self) -> Any:
        """Return a stateless anonymous Supabase client (never holds a user JWT)."""
        self._require_supabase_config()
        if self._anon_client is None:
            create_client, _ = self._import_supabase_factory()
            self._anon_client = create_client(
                self.settings.supabase_url,
                self.settings.supabase_anon_key,
            )
        return self._anon_client

    def get_service_client(self) -> Any:
        """Return a server-only service-role Supabase client (never expose to frontend)."""
        self._require_supabase_config(require_service_role=True)
        if self._service_client is None:
            create_client, _ = self._import_supabase_factory()
            self._service_client = create_client(
                self.settings.supabase_url,
                self.settings.supabase_service_role_key,
            )
        return self._service_client

    def get_user_client(self, access_token: str) -> Any:
        """Create an isolated, request-scoped Supabase client authenticated as one user."""
        self._require_supabase_config()
        create_client, ClientOptions = self._import_supabase_factory()
        options = ClientOptions(
            headers={"Authorization": f"Bearer {access_token}"},
            auto_refresh_token=False,
            persist_session=False,
        )
        return create_client(
            self.settings.supabase_url,
            self.settings.supabase_anon_key,
            options=options,
        )

    async def get_user_from_token(self, access_token: str) -> dict[str, Any] | None:
        """Verify a user's Bearer JWT against Supabase Auth and return user attributes."""
        client = self.get_anon_client()

        def _verify() -> dict[str, Any] | None:
            response = client.auth.get_user(access_token)
            user = getattr(response, "user", None)
            if user is None:
                return None
            return {
                "id": str(user.id),
                "email": getattr(user, "email", None),
                "user_metadata": getattr(user, "user_metadata", None) or {},
            }

        try:
            return await asyncio.to_thread(_verify)
        except ConfigurationError:
            raise
        except Exception as exc:
            logger.info("Supabase token verification failed: %s", type(exc).__name__)
            return None

    async def _run_query(self, fn: Any) -> Any:
        try:
            return await asyncio.to_thread(fn)
        except (ConfigurationError, NotFoundError):
            raise
        except Exception as exc:
            logger.error("Supabase database operation failed: %s", exc)
            raise ExternalServiceError("Database operation failed.") from exc

    # -------------------------------------------------------------------------
    # Profiles
    # -------------------------------------------------------------------------
    async def get_profile(self, access_token: str, user_id: str) -> dict[str, Any] | None:
        client = self.get_user_client(access_token)

        def _op() -> dict[str, Any] | None:
            res = (
                client.table("profiles")
                .select("*")
                .eq("id", user_id)
                .maybe_single()
                .execute()
            )
            return res.data if res else None

        return await self._run_query(_op)

    async def update_profile(
        self, access_token: str, user_id: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        client = self.get_user_client(access_token)

        def _op() -> dict[str, Any]:
            res = (
                client.table("profiles")
                .update(payload)
                .eq("id", user_id)
                .execute()
            )
            if not res.data:
                raise NotFoundError("User profile not found.")
            return res.data[0]

        return await self._run_query(_op)

    # -------------------------------------------------------------------------
    # Trips & Itineraries
    # -------------------------------------------------------------------------
    async def create_trip(self, access_token: str, payload: dict[str, Any]) -> dict[str, Any]:
        client = self.get_user_client(access_token)

        def _op() -> dict[str, Any]:
            res = client.table("trips").insert(payload).execute()
            if not res.data:
                raise ExternalServiceError("Failed to create trip record.")
            return res.data[0]

        return await self._run_query(_op)

    async def list_trips(self, access_token: str, user_id: str) -> list[dict[str, Any]]:
        client = self.get_user_client(access_token)

        def _op() -> list[dict[str, Any]]:
            res = (
                client.table("trips")
                .select("*")
                .eq("user_id", user_id)
                .order("created_at", desc=True)
                .execute()
            )
            return res.data or []

        return await self._run_query(_op)

    async def get_trip(self, access_token: str, trip_id: str) -> dict[str, Any] | None:
        client = self.get_user_client(access_token)

        def _op() -> dict[str, Any] | None:
            res = (
                client.table("trips")
                .select("*")
                .eq("id", trip_id)
                .maybe_single()
                .execute()
            )
            return res.data if res else None

        return await self._run_query(_op)

    async def update_trip(
        self, access_token: str, trip_id: str, user_id: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        client = self.get_user_client(access_token)

        def _op() -> dict[str, Any]:
            res = (
                client.table("trips")
                .update(payload)
                .eq("id", trip_id)
                .eq("user_id", user_id)
                .execute()
            )
            if not res.data:
                raise NotFoundError("Trip not found.")
            return res.data[0]

        return await self._run_query(_op)

    async def delete_trip(self, access_token: str, trip_id: str, user_id: str) -> bool:
        client = self.get_user_client(access_token)

        def _op() -> bool:
            res = (
                client.table("trips")
                .delete()
                .eq("id", trip_id)
                .eq("user_id", user_id)
                .execute()
            )
            return bool(res.data)

        return await self._run_query(_op)

    async def replace_trip_itineraries(
        self, access_token: str, trip_id: str, days: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        client = self.get_user_client(access_token)

        def _op() -> list[dict[str, Any]]:
            client.table("itineraries").delete().eq("trip_id", trip_id).execute()
            if not days:
                return []
            res = client.table("itineraries").insert(days).execute()
            return res.data or []

        return await self._run_query(_op)

    async def get_trip_itineraries(self, access_token: str, trip_id: str) -> list[dict[str, Any]]:
        client = self.get_user_client(access_token)

        def _op() -> list[dict[str, Any]]:
            res = (
                client.table("itineraries")
                .select("*")
                .eq("trip_id", trip_id)
                .order("day_number", desc=False)
                .execute()
            )
            return res.data or []

        return await self._run_query(_op)

    # -------------------------------------------------------------------------
    # Saved Places
    # -------------------------------------------------------------------------
    async def list_saved_places(self, access_token: str, user_id: str) -> list[dict[str, Any]]:
        client = self.get_user_client(access_token)

        def _op() -> list[dict[str, Any]]:
            res = (
                client.table("saved_places")
                .select("*")
                .eq("user_id", user_id)
                .order("created_at", desc=True)
                .execute()
            )
            return res.data or []

        return await self._run_query(_op)

    async def create_saved_place(self, access_token: str, payload: dict[str, Any]) -> dict[str, Any]:
        client = self.get_user_client(access_token)

        def _op() -> dict[str, Any]:
            res = client.table("saved_places").insert(payload).execute()
            if not res.data:
                raise ExternalServiceError("Failed to save place.")
            return res.data[0]

        return await self._run_query(_op)

    async def delete_saved_place(
        self, access_token: str, place_id: str, user_id: str
    ) -> bool:
        client = self.get_user_client(access_token)

        def _op() -> bool:
            res = (
                client.table("saved_places")
                .delete()
                .eq("id", place_id)
                .eq("user_id", user_id)
                .execute()
            )
            return bool(res.data)

        return await self._run_query(_op)

    # -------------------------------------------------------------------------
    # Recommendation History
    # -------------------------------------------------------------------------
    async def save_recommendation_history(
        self, access_token: str, payload: dict[str, Any]
    ) -> dict[str, Any]:
        client = self.get_user_client(access_token)

        def _op() -> dict[str, Any]:
            res = client.table("recommendation_history").insert(payload).execute()
            if not res.data:
                raise ExternalServiceError("Failed to persist recommendation history.")
            return res.data[0]

        return await self._run_query(_op)

    async def list_recommendation_history(
        self, access_token: str, user_id: str, limit: int = 20
    ) -> list[dict[str, Any]]:
        client = self.get_user_client(access_token)

        def _op() -> list[dict[str, Any]]:
            res = (
                client.table("recommendation_history")
                .select("*")
                .eq("user_id", user_id)
                .order("created_at", desc=True)
                .limit(limit)
                .execute()
            )
            return res.data or []

        return await self._run_query(_op)

    # -------------------------------------------------------------------------
    # Trip Sharing
    # -------------------------------------------------------------------------
    async def create_trip_share(self, access_token: str, payload: dict[str, Any]) -> dict[str, Any]:
        client = self.get_user_client(access_token)

        def _op() -> dict[str, Any]:
            res = client.table("trip_shares").insert(payload).execute()
            if not res.data:
                raise ExternalServiceError("Failed to create trip share link.")
            return res.data[0]

        return await self._run_query(_op)

    async def get_shared_trip_by_token(self, share_token: str) -> dict[str, Any] | None:
        """Resolve a share token using the server-only client / RPC function."""
        client = self.get_service_client()

        def _op() -> dict[str, Any] | None:
            res = client.rpc("get_shared_trip_by_token", {"p_share_token": share_token}).execute()
            return res.data if res and res.data else None

        return await self._run_query(_op)


@lru_cache(maxsize=1)
def get_database_service() -> DatabaseService:
    """Return cached DatabaseService configured from environment settings."""
    return DatabaseService(settings=get_settings())
