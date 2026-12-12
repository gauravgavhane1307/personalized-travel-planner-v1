# API Reference

All routes are mounted under `/api`. Protected endpoints require a valid Supabase JWT in the `Authorization: Bearer <token>` header.

## Error Response Format

All error responses use a consistent structure:

```json
{
  "error": {
    "code": "not_found",
    "message": "Trip not found.",
    "details": null
  }
}
```

Common HTTP status codes:
- `401 Unauthorized` (`authentication_error`): Missing, malformed, or expired Bearer token
- `403 Forbidden` (`authorization_error`): Authenticated user does not own the resource
- `404 Not Found` (`not_found`): Resource or share token not found
- `422 Unprocessable Entity` (`validation_error`): Invalid request payload
- `429 Too Many Requests` (`rate_limit_exceeded`): Upstream AI or Unsplash rate limit hit
- `502 Bad Gateway` (`ai_response_error` / `external_service_error`): Truncated/invalid AI JSON or upstream failure

---

## Health

### `GET /api/health`
- **Auth**: Public
- **Response (`200`)**: Service status, version, environment, and configured `ai_provider`.

---

## Authentication

### `GET /api/auth/me`
- **Auth**: Bearer token required
- **Response (`200`)**: `UserProfileResponse` for the authenticated user.

---

## Trips

### `POST /api/trips/generate`
- **Auth**: Bearer token required
- **Body**: `TripGenerateRequest` (`destination`, `start_date`, `end_date`, `travellers_count`, `budget_total`, `currency`, `travel_style`, `preferences`)
- **Behavior**: Generates trip overview and per-day activities via AI, optimizes activity sequence per day via `RouteOptimizerService`, optionally fetches a cover photo via Unsplash, and saves trip + itineraries to Supabase.
- **Response (`201`)**: `TripDetailResponse`

### `GET /api/trips`
- **Auth**: Bearer token required
- **Response (`200`)**: `TripListResponse` (`items`, `total`) scoped to the authenticated user.

### `GET /api/trips/{trip_id}`
- **Auth**: Bearer token required (owner only)
- **Response (`200`)**: `TripDetailResponse` including ordered `itineraries`.

### `PUT /api/trips/{trip_id}`
- **Auth**: Bearer token required (owner only)
- **Body**: `TripUpdateRequest` (supports partial metadata updates and optional replacement `itineraries`)
- **Response (`200`)**: Updated `TripDetailResponse`.

### `DELETE /api/trips/{trip_id}`
- **Auth**: Bearer token required (owner only)
- **Response (`204`)**: Empty body; cascades to `itineraries` and `trip_shares`.

---

## Recommendations

### `POST /api/recommendations/generate`
- **Auth**: Bearer token required
- **Body**: `RecommendationRequest`
- **Behavior**: Generates personalized destination suggestions using the active AI provider, optionally enriches destination image URLs from Unsplash, and logs the query and results in `recommendation_history`.
- **Response (`200`)**: `RecommendationResponse`

### `GET /api/recommendations/history`
- **Auth**: Bearer token required
- **Response (`200`)**: List of `RecommendationHistoryItem` records owned by the user.

---

## Saved Places

### `GET /api/saved-places`
- **Auth**: Bearer token required
- **Response (`200`)**: `SavedPlaceListResponse` (`items`, `total`).

### `POST /api/saved-places`
- **Auth**: Bearer token required
- **Body**: `SavedPlaceCreateRequest`
- **Response (`201`)**: `SavedPlaceResponse`.

### `DELETE /api/saved-places/{place_id}`
- **Auth**: Bearer token required (owner only)
- **Response (`204`)**: Empty body.

---

## Images

### `GET /api/images/search`
- **Auth**: Bearer token required
- **Query Params**: `query` (min 2 chars), `per_page` (1–20, default 6), `orientation` (`landscape` | `portrait` | `squarish`)
- **Response (`200`)**: Unsplash photo results with URLs and photographer attribution.

---

## Sharing

### `POST /api/trips/{trip_id}/share`
- **Auth**: Bearer token required (trip owner only)
- **Body**: `TripShareCreateRequest` (`allow_copy`, `expires_in_days`)
- **Response (`201`)**: `TripShareResponse` containing `share_token` and `share_url`.

### `GET /api/shared/{share_token}`
- **Auth**: Public (token-scoped access)
- **Response (`200`)**: `SharedTripViewResponse` containing read-only share metadata, trip summary, and daily itineraries.
