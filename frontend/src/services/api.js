import { supabase } from "./supabase";

const RAW_API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").trim();
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status = 0, code = "api_error", details = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function resolveAccessToken(explicitToken) {
  if (explicitToken) return explicitToken;
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

function extractErrorPayload(payload, status) {
  if (payload && typeof payload === "object") {
    if (payload.error && typeof payload.error === "object") {
      return {
        message: payload.error.message || `Request failed (${status})`,
        code: payload.error.code || "api_error",
        details: payload.error.details ?? null,
      };
    }
    if (typeof payload.detail === "string") {
      return { message: payload.detail, code: "http_error", details: null };
    }
  }
  return {
    message: `Request failed with status ${status}.`,
    code: "http_error",
    details: null,
  };
}

export async function apiRequest(
  path,
  { method = "GET", body = undefined, requiresAuth = true, accessToken = null, signal } = {}
) {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (requiresAuth) {
    const token = await resolveAccessToken(accessToken);
    if (!token) {
      throw new ApiError("Please sign in to continue.", {
        status: 401,
        code: "authentication_error",
      });
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      "Unable to reach the backend server. Verify VITE_API_URL and confirm FastAPI is running.",
      { status: 0, code: "network_error" }
    );
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => null);

  if (!response.ok) {
    const parsed = extractErrorPayload(payload, response.status);
    throw new ApiError(parsed.message, {
      status: response.status,
      code: parsed.code,
      details: parsed.details,
    });
  }

  return payload;
}

export function checkBackendHealth(signal) {
  return apiRequest("/api/health", { requiresAuth: false, signal });
}
