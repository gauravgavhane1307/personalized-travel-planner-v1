"""Tests for the heuristic route optimization service."""

from app.schemas.itinerary import ActivityItem, ItineraryDayCreate
from app.services.route_optimizer import RouteOptimizerService


def test_route_optimizer_groups_same_area_to_prevent_backtracking() -> None:
    optimizer = RouteOptimizerService()
    day = ItineraryDayCreate(
        day_number=1,
        theme="Historic Core & Waterfront",
        morning_activities=[
            ActivityItem(name="Old Town Square", area="Old Town", duration_minutes=60),
            ActivityItem(name="Harbor Market", area="Waterfront", duration_minutes=60),
            ActivityItem(name="Old Town Cathedral", area="Old Town", duration_minutes=60),
        ],
        afternoon_activities=[
            ActivityItem(name="Art Museum", area="Museum District", duration_minutes=90),
            ActivityItem(name="Pier Walk", area="Waterfront", duration_minutes=60),
        ],
        evening_activities=[
            ActivityItem(name="Dinner Bistro", area="Waterfront", duration_minutes=90),
        ],
    )

    optimized = optimizer.optimize_day(day)

    morning_areas = [a.area for a in optimized.morning_activities]
    assert morning_areas == ["Old Town", "Old Town", "Waterfront"]

    # Afternoon continues in Waterfront (last area of morning) before switching to Museum District.
    afternoon_areas = [a.area for a in optimized.afternoon_activities]
    assert afternoon_areas == ["Waterfront", "Museum District"]

    assert optimized.morning_activities[0].start_time == "09:00"
    assert optimized.morning_activities[0].travel_time_from_prev_minutes == 0
    assert optimized.morning_activities[1].travel_time_from_prev_minutes == optimizer.SAME_AREA_TRAVEL_MINUTES

    assert optimized.route_summary.is_live_routing is False
    assert optimized.route_summary.estimated_activity_minutes == 420
    assert optimized.route_summary.estimated_total_travel_minutes > 0
