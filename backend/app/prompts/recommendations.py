"""Concise JSON prompts for personalized destination recommendations."""

from app.schemas.recommendation import RecommendationRequest

RECOMMENDATIONS_SYSTEM_PROMPT = (
    "You are an expert travel advisor. Always return a single compact, valid JSON object "
    "with no markdown or extra prose."
)


def build_recommendations_prompt(request: RecommendationRequest) -> str:
    """Build a concise JSON prompt for destination recommendations."""
    interests = ", ".join(request.interests) or "culture, food, sightseeing"
    filters = []
    if request.preferred_climate:
        filters.append(f"climate={request.preferred_climate}")
    if request.region:
        filters.append(f"region={request.region}")
    if request.origin_city:
        filters.append(f"origin={request.origin_city}")
    if request.season:
        filters.append(f"season={request.season}")
    extra = f" Constraints: {', '.join(filters)}." if filters else ""

    return (
        f"Recommend {request.count} travel destinations for {request.travellers_count} traveller(s), "
        f"{request.duration_days} days, budget {request.budget_total} {request.currency}, "
        f"style={request.travel_style}, interests={interests}.{extra}\n"
        "Return valid JSON matching this schema:\n"
        "{\n"
        '  "recommendations": [\n'
        "    {\n"
        '      "destination": "City",\n'
        '      "country": "Country",\n'
        '      "match_score": 90,\n'
        '      "summary": "1-2 concise sentences",\n'
        '      "highlights": ["highlight 1", "highlight 2", "highlight 3"],\n'
        '      "best_time_to_visit": "e.g. Apr-Jun",\n'
        '      "estimated_budget": number,\n'
        f'      "currency": "{request.currency}",\n'
        f'      "suggested_duration_days": {request.duration_days},\n'
        '      "ideal_for": ["tag1", "tag2"]\n'
        "    }\n"
        "  ]\n"
        "}"
    )
