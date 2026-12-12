import { apiRequest } from "./api";

export function generateRecommendations(payload) {
  return apiRequest("/api/recommendations/generate", {
    method: "POST",
    body: payload,
  });
}

export function listRecommendationHistory() {
  return apiRequest("/api/recommendations/history");
}

export function searchImages(query, { perPage = 6, orientation = "landscape" } = {}) {
  const params = new URLSearchParams({
    query: query.trim(),
    per_page: String(perPage),
    orientation,
  });
  return apiRequest(`/api/images/search?${params.toString()}`);
}
