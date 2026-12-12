"""AI orchestration service for generating structured itineraries and recommendations."""

from datetime import timedelta
from functools import lru_cache
from typing import Any

from pydantic import ValidationError

from app.config import Settings, get_settings
from app.prompts.itinerary import (
    ITINERARY_SYSTEM_PROMPT,
    build_single_day_itinerary_prompt,
    build_trip_overview_prompt,
)
from app.prompts.recommendations import (
    RECOMMENDATIONS_SYSTEM_PROMPT,
    build_recommendations_prompt,
)
from app.providers import LLMProvider, create_ai_provider
from app.schemas.itinerary import DailyBudget, ItineraryDayCreate
from app.schemas.recommendation import DestinationRecommendation, RecommendationRequest
from app.schemas.trip import BudgetBreakdown, TransportationInfo, TripGenerateRequest
from app.utils.errors import AIResponseError


class AIService:
    """High-level AI service wrapping the configured LLMProvider."""

    def __init__(self, provider: LLMProvider, settings: Settings) -> None:
        self.provider = provider
        self.settings = settings

    @property
    def provider_name(self) -> str:
        return self.provider.provider_name

    @property
    def model_name(self) -> str:
        return self.provider.model_name

    async def generate_trip_plan(
        self, request: TripGenerateRequest
    ) -> tuple[dict[str, Any], list[ItineraryDayCreate]]:
        """Generate trip overview + per-day itineraries with strict JSON/Pydantic validation."""
        overview_response = await self.provider.generate(
            build_trip_overview_prompt(request),
            system_prompt=ITINERARY_SYSTEM_PROMPT,
            json_mode=True,
            max_tokens=min(self.settings.ai_max_output_tokens, 600),
        )
        overview_data = overview_response.data or {}
        if not overview_data:
            raise AIResponseError("AI provider did not return structured trip overview data.")

        try:
            budget_breakdown = BudgetBreakdown.model_validate(
                overview_data.get("budget_breakdown") or {"currency": request.currency}
            )
            transportation_info = TransportationInfo.model_validate(
                overview_data.get("transportation_info") or {}
            )
        except ValidationError as exc:
            raise AIResponseError(
                "AI trip overview failed schema validation.",
                details=exc.errors(),
            ) from exc

        days: list[ItineraryDayCreate] = []
        covered_areas: list[str] = []

        for offset in range(request.duration_days):
            day_number = offset + 1
            day_date = request.start_date + timedelta(days=offset)
            day_prompt = build_single_day_itinerary_prompt(
                request=request,
                day_number=day_number,
                day_date=day_date.isoformat(),
                previous_areas=covered_areas[-4:] if covered_areas else None,
            )
            day_response = await self.provider.generate(
                day_prompt,
                system_prompt=ITINERARY_SYSTEM_PROMPT,
                json_mode=True,
                max_tokens=self.settings.groq_effective_max_tokens
                if self.provider.provider_name == "groq"
                else self.settings.ai_max_output_tokens,
            )
            day_data = day_response.data
            if not day_data:
                raise AIResponseError(
                    f"AI provider failed to return structured JSON for day {day_number}."
                )

            day_data["day_number"] = day_number
            day_data["date"] = day_date
            if "daily_budget" not in day_data or not isinstance(day_data["daily_budget"], dict):
                day_data["daily_budget"] = DailyBudget(currency=request.currency).model_dump()
            else:
                day_data["daily_budget"].setdefault("currency", request.currency)

            try:
                validated_day = ItineraryDayCreate.model_validate(day_data)
            except ValidationError as exc:
                raise AIResponseError(
                    f"AI itinerary for day {day_number} failed schema validation.",
                    details=exc.errors(),
                ) from exc

            if validated_day.area_focus:
                covered_areas.append(validated_day.area_focus)
            days.append(validated_day)

        overview_payload = {
            "title": request.title
            or str(overview_data.get("title") or f"{request.destination} Itinerary").strip(),
            "summary": str(overview_data.get("summary") or "").strip(),
            "budget_breakdown": budget_breakdown.model_dump(),
            "transportation_info": transportation_info.model_dump(),
        }
        return overview_payload, days

    async def generate_recommendations(
        self, request: RecommendationRequest
    ) -> list[DestinationRecommendation]:
        """Generate validated destination recommendations from user travel preferences."""
        prompt = build_recommendations_prompt(request)
        response = await self.provider.generate(
            prompt,
            system_prompt=RECOMMENDATIONS_SYSTEM_PROMPT,
            json_mode=True,
            max_tokens=self.settings.groq_effective_max_tokens
            if self.provider.provider_name == "groq"
            else self.settings.ai_max_output_tokens,
        )
        data = response.data or {}
        raw_items = data.get("recommendations")
        if not isinstance(raw_items, list) or not raw_items:
            raise AIResponseError(
                "AI provider returned no valid destination recommendations."
            )

        validated: list[DestinationRecommendation] = []
        for item in raw_items[: request.count]:
            if isinstance(item, dict):
                item.setdefault("currency", request.currency)
            try:
                validated.append(DestinationRecommendation.model_validate(item))
            except ValidationError as exc:
                raise AIResponseError(
                    "AI recommendation item failed schema validation.",
                    details=exc.errors(),
                ) from exc

        return validated


@lru_cache(maxsize=1)
def get_ai_service() -> AIService:
    """Return cached AIService bound to the configured LLMProvider."""
    settings = get_settings()
    provider = create_ai_provider(settings)
    return AIService(provider=provider, settings=settings)
