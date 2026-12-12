"""Heuristic route optimization service for daily itinerary activities."""

import math
from collections import defaultdict

from app.schemas.itinerary import ActivityItem, ItineraryDayCreate, RouteSummary


class RouteOptimizerService:
    """Orders daily activities by area proximity and realistic time blocks.

    Note: Travel time estimates are heuristic (area-based or straight-line distance)
    and never claim live traffic or external routing data.
    """

    SAME_AREA_TRAVEL_MINUTES = 10
    DIFFERENT_AREA_TRAVEL_MINUTES = 25
    MIN_BREAK_MINUTES = 10

    @staticmethod
    def _normalize_area(area: str | None) -> str:
        if not area or not area.strip():
            return "general"
        return " ".join(area.strip().lower().split())

    @staticmethod
    def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        radius_km = 6371.0
        phi1, phi2 = math.radians(lat1), math.radians(lat2)
        dphi = math.radians(lat2 - lat1)
        dlambda = math.radians(lon2 - lon1)
        a = (
            math.sin(dphi / 2) ** 2
            + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
        )
        return 2 * radius_km * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    def _estimate_travel_minutes(
        self, prev_item: ActivityItem | None, next_item: ActivityItem
    ) -> int:
        if prev_item is None:
            return 0

        if (
            prev_item.latitude is not None
            and prev_item.longitude is not None
            and next_item.latitude is not None
            and next_item.longitude is not None
        ):
            distance_km = self._haversine_km(
                prev_item.latitude,
                prev_item.longitude,
                next_item.latitude,
                next_item.longitude,
            )
            # Heuristic urban transit speed (~18 km/h) plus 5 min transition buffer
            return max(5, min(90, int(round((distance_km / 18.0) * 60)) + 5))

        if self._normalize_area(prev_item.area) == self._normalize_area(next_item.area):
            return self.SAME_AREA_TRAVEL_MINUTES
        return self.DIFFERENT_AREA_TRAVEL_MINUTES

    @staticmethod
    def _format_minutes_as_hhmm(total_minutes: int) -> str:
        clamped = max(0, min(23 * 60 + 55, total_minutes))
        hours = clamped // 60
        minutes = clamped % 60
        return f"{hours:02d}:{minutes:02d}"

    def _order_block(
        self,
        activities: list[ActivityItem],
        previous_area_key: str | None = None,
    ) -> list[ActivityItem]:
        """Group activities by normalized area to eliminate backtracking within a block."""
        if len(activities) <= 1:
            return list(activities)

        grouped: dict[str, list[ActivityItem]] = defaultdict(list)
        area_order: list[str] = []
        for activity in activities:
            key = self._normalize_area(activity.area)
            if key not in grouped:
                area_order.append(key)
            grouped[key].append(activity)

        # Prefer continuing in the same area as the previous time block to avoid extra transit.
        if previous_area_key and previous_area_key in grouped:
            area_order.remove(previous_area_key)
            area_order.insert(0, previous_area_key)

        ordered: list[ActivityItem] = []
        for area_key in area_order:
            cluster = grouped[area_key]
            # If coordinates exist within a cluster, order greedily by nearest neighbor.
            if all(item.latitude is not None and item.longitude is not None for item in cluster):
                remaining = list(cluster)
                current = remaining.pop(0)
                ordered.append(current)
                while remaining:
                    nearest_idx = min(
                        range(len(remaining)),
                        key=lambda idx: self._haversine_km(
                            current.latitude,  # type: ignore[arg-type]
                            current.longitude,  # type: ignore[arg-type]
                            remaining[idx].latitude,  # type: ignore[arg-type]
                            remaining[idx].longitude,  # type: ignore[arg-type]
                        ),
                    )
                    current = remaining.pop(nearest_idx)
                    ordered.append(current)
            else:
                ordered.extend(cluster)

        return ordered

    def _schedule_block(
        self,
        activities: list[ActivityItem],
        block_start_minutes: int,
        prev_activity: ActivityItem | None,
    ) -> tuple[list[ActivityItem], ActivityItem | None, int, int]:
        scheduled: list[ActivityItem] = []
        cursor = block_start_minutes
        travel_sum = 0
        activity_sum = 0
        last_item = prev_activity

        for item in activities:
            travel_mins = self._estimate_travel_minutes(last_item, item)
            if last_item is not None:
                cursor += travel_mins + self.MIN_BREAK_MINUTES

            updated_item = item.model_copy(
                update={
                    "start_time": self._format_minutes_as_hhmm(cursor),
                    "travel_time_from_prev_minutes": travel_mins,
                }
            )
            scheduled.append(updated_item)
            cursor += item.duration_minutes
            travel_sum += travel_mins
            activity_sum += item.duration_minutes
            last_item = updated_item

        return scheduled, last_item, travel_sum, activity_sum

    def optimize_day(self, day: ItineraryDayCreate) -> ItineraryDayCreate:
        """Optimize activity ordering and practical schedule for a single itinerary day."""
        morning = self._order_block(day.morning_activities)
        last_morning_area = self._normalize_area(morning[-1].area) if morning else None

        afternoon = self._order_block(day.afternoon_activities, previous_area_key=last_morning_area)
        last_afternoon_area = (
            self._normalize_area(afternoon[-1].area) if afternoon else last_morning_area
        )

        evening = self._order_block(day.evening_activities, previous_area_key=last_afternoon_area)

        sched_morning, last_item, m_travel, m_act = self._schedule_block(
            morning, block_start_minutes=9 * 60, prev_activity=None
        )
        sched_afternoon, last_item, a_travel, a_act = self._schedule_block(
            afternoon, block_start_minutes=13 * 60 + 30, prev_activity=last_item
        )
        sched_evening, _, e_travel, e_act = self._schedule_block(
            evening, block_start_minutes=18 * 60 + 30, prev_activity=last_item
        )

        all_items = sched_morning + sched_afternoon + sched_evening
        areas_visited: list[str] = []
        seen_areas: set[str] = set()
        for item in all_items:
            norm = self._normalize_area(item.area)
            if norm not in seen_areas:
                seen_areas.add(norm)
                areas_visited.append(item.area.strip() or "City Center")

        route_summary = RouteSummary(
            areas_visited=areas_visited,
            estimated_total_travel_minutes=m_travel + a_travel + e_travel,
            estimated_activity_minutes=m_act + a_act + e_act,
            is_live_routing=False,
            optimization_notes=(
                "Activities grouped by area to minimize backtracking. "
                "Travel times are heuristic estimates (not live traffic data)."
            ),
        )

        return day.model_copy(
            update={
                "morning_activities": sched_morning,
                "afternoon_activities": sched_afternoon,
                "evening_activities": sched_evening,
                "route_summary": route_summary,
            }
        )

    def optimize_itinerary(self, days: list[ItineraryDayCreate]) -> list[ItineraryDayCreate]:
        """Optimize all days of a trip itinerary in sequence."""
        return [self.optimize_day(day) for day in days]
