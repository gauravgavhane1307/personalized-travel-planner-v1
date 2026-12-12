import { apiRequest } from "./api";

export function generateTrip(payload) {
  return apiRequest("/api/trips/generate", {
    method: "POST",
    body: payload,
  });
}

export function listTrips() {
  return apiRequest("/api/trips");
}

export function getTrip(tripId) {
  return apiRequest(`/api/trips/${encodeURIComponent(tripId)}`);
}

export function updateTrip(tripId, payload) {
  return apiRequest(`/api/trips/${encodeURIComponent(tripId)}`, {
    method: "PUT",
    body: payload,
  });
}

export function deleteTrip(tripId) {
  return apiRequest(`/api/trips/${encodeURIComponent(tripId)}`, {
    method: "DELETE",
  });
}

export function createTripShare(tripId, payload = { allow_copy: false, expires_in_days: 30 }) {
  return apiRequest(`/api/trips/${encodeURIComponent(tripId)}/share`, {
    method: "POST",
    body: payload,
  });
}

export function getSharedTrip(shareToken) {
  return apiRequest(`/api/shared/${encodeURIComponent(shareToken)}`, {
    requiresAuth: false,
  });
}
