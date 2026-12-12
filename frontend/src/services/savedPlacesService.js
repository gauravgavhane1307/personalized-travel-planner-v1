import { apiRequest } from "./api";

export function listSavedPlaces() {
  return apiRequest("/api/saved-places");
}

export function createSavedPlace(payload) {
  return apiRequest("/api/saved-places", {
    method: "POST",
    body: payload,
  });
}

export function deleteSavedPlace(placeId) {
  return apiRequest(`/api/saved-places/${encodeURIComponent(placeId)}`, {
    method: "DELETE",
  });
}
