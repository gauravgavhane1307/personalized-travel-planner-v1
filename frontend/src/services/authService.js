import { apiRequest } from "./api";

export function fetchCurrentProfile(accessToken = null) {
  return apiRequest("/api/auth/me", { accessToken });
}
