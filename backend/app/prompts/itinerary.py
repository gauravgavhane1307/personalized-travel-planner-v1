"""Concise JSON prompts for itinerary generation designed to fit within Groq token limits."""

from app.schemas.trip import TripGenerateRequest

ITINERARY_SYSTEM_PROMPT = (
    "You are an expert travel planner. Always return a single compact, valid JSON object "
    "with no markdown or extra prose. Keep descriptions concise (under 18 words each) so the "
    "complete JSON fits cleanly within output token limits."
)


def build_trip_overview_prompt(request: TripGenerateRequest) -> str:
    """Build a compact JSON prompt for trip summary, budget breakdown, and transport info."""
    interests = ", ".join(request.preferences.interests) or "general sightseeing"
    return (
        f"Return a JSON object for a {request.duration_days}-day {request.travel_style} trip to "
        f"{request.destination}"
        f"{f', {request.country}' if request.country else ''} "
        f"({request.start_date} to {request.end_date}) for {request.travellers_count} traveller(s) "
        f"with total budget {request.budget_total} {request.currency}. "
        f"Interests: {interests}. Pace: {request.preferences.pace}.\n"
        "JSON schema:\n"
        "{\n"
        '  "title": "string",\n'
        '  "summary": "string (1-2 concise sentences)",\n'
        '  "budget_breakdown": {\n'
        '    "accommodation": number, "food": number, "transportation": number,\n'
        '    "activities": number, "miscellaneous": number, "total": number,\n'
        f'    "currency": "{request.currency}", "notes": "string"\n'
        "  },\n"
        '  "transportation_info": {\n'
        '    "arrival_options": ["string"], "local_transit": ["string"],\n'
        '    "pass_recommendations": "string", "estimated_daily_cost": number, "notes": "string"\n'
        "  }\n"
        "}"
    )


def build_single_day_itinerary_prompt(
    request: TripGenerateRequest,
    day_number: int,
    day_date: str,
    previous_areas: list[str] | None = None,
) -> str:
    """Build a compact JSON prompt for one itinerary day to stay safely under 900 output tokens."""
    interests = ", ".join(request.preferences.interests) or "highlights, local food"
    dietary = ", ".join(request.preferences.dietary_restrictions) or "none"
    daily_target = round(request.budget_total / max(request.duration_days, 1), 2)
    prior_note = (
        f" Avoid repeating areas already covered: {', '.join(previous_areas)}."
        if previous_areas
        else ""
    )

    return (
        f"Generate Day {day_number} of {request.duration_days} ({day_date}) in {request.destination} "
        f"for {request.travellers_count} traveller(s). Style: {request.travel_style}. "
        f"Pace: {request.preferences.pace}. Interests: {interests}. Dietary: {dietary}. "
        f"Target daily budget: ~{daily_target} {request.currency}.{prior_note}\n"
        "Group activities in 1-2 nearby neighborhoods to minimize backtracking. "
        "Include 1-2 items each for morning, afternoon, and evening.\n"
        "Return valid JSON matching this exact structure:\n"
        "{\n"
        f'  "day_number": {day_number},\n'
        '  "theme": "string",\n'
        '  "area_focus": "string",\n'
        '  "morning_activities": [{\n'
        '    "name": "string", "description": "short string", "category": "string",\n'
        '    "area": "neighborhood", "start_time": "09:00", "duration_minutes": 90,\n'
        '    "estimated_cost": number, "notes": "short tip"\n'
        "  }],\n"
        '  "afternoon_activities": [same item shape],\n'
        '  "evening_activities": [same item shape],\n'
        '  "daily_budget": {\n'
        '    "accommodation": number, "food": number, "transportation": number,\n'
        f'    "activities": number, "miscellaneous": number, "total": number, "currency": "{request.currency}"\n'
        "  },\n"
        '  "transportation_notes": "short string",\n'
        '  "notes": "short string"\n'
        "}"
    )
