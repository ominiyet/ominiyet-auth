/**
 * HTTP Service
 *
 * Centralized HTTP client for communicating with the Ominiyet Villa API.
 * Handles:
 *   - Base URL configuration via NEXT_PUBLIC_API_BASE_URL
 *   - Automatic JSON serialization/deserialization
 *   - Access token injection via Authorization header
 *   - Automatic token refresh on 401 responses
 *   - Single-session displacement interception on 409 responses
 *   - Structured error handling
 */

import { ApiResponse, ApiErrorResponse } from "@/types/auth/Api.types";
import { getAccessToken, getRefreshToken } from "./cookieService";

// ─── Configuration ────────────────────────────────────────────────────────────

const rawBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
const API_BASE_URL = (rawBaseUrl && rawBaseUrl.length > 0 ? rawBaseUrl : "http://localhost:8082").replace(/\/+$/, "");

// ─── Types ────────────────────────────────────────────────────────────────────

export interface HttpOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  skipAuth?: boolean;      // Skip attaching the access token
  skipRefresh?: boolean;   // Skip automatic token refresh on 401
}

export class ApiError extends Error {
  public status: number;
  public errors?: Record<string, string>;
  public response?: ApiErrorResponse;

  constructor(message: string, status: number, response?: ApiErrorResponse) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = response?.errors;
    this.response = response;
  }
}

// ─── Token refresh lock ───────────────────────────────────────────────────────

let refreshPromise: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) return false;

      // Dynamic import to avoid circular dependency
      const { authService } = await import("./authService");
      await authService.refreshTokens();
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ─── Core Request Function ────────────────────────────────────────────────────

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: HttpOptions = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${path}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...options.headers,
  };

  // Attach access token if available and not skipped
  if (!options.skipAuth) {
    const token = getAccessToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const fetchOptions: RequestInit = {
    method,
    headers,
    signal: options.signal,
  };

  if (body !== undefined && body !== null) {
    fetchOptions.body = JSON.stringify(body);
  }

  let response = await fetch(url, fetchOptions);

  // Handle 409 — session replaced on another device
  if (response.status === 409) {
    const contentType409 = response.headers.get("content-type") ?? "";
    if (contentType409.includes("application/json")) {
      const errorData = await response.json();
      if (errorData?.error === "SESSION_REPLACED") {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("session-replaced", {
              detail: { message: errorData.message },
            })
          );
        }
        throw new ApiError(
          errorData.message ?? "Session replaced",
          409,
          errorData
        );
      }
    }
  }

  // Handle 401 — attempt token refresh and retry once
  if (response.status === 401 && !options.skipAuth && !options.skipRefresh) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      const newToken = getAccessToken();
      if (newToken) {
        headers["Authorization"] = `Bearer ${newToken}`;
      }
      response = await fetch(url, { ...fetchOptions, headers });
    }
  }

  // Parse response
  const contentType = response.headers.get("content-type") ?? "";
  let data: unknown;

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorResponse = data as ApiErrorResponse;
    throw new ApiError(
      errorResponse?.message ?? `Request failed with status ${response.status}`,
      response.status,
      errorResponse
    );
  }

  return data as ApiResponse<T>;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const httpService = {
  get<T>(path: string, options?: HttpOptions): Promise<ApiResponse<T>> {
    return request<T>("GET", path, undefined, options);
  },

  post<T>(path: string, body?: unknown, options?: HttpOptions): Promise<ApiResponse<T>> {
    return request<T>("POST", path, body, options);
  },

  put<T>(path: string, body?: unknown, options?: HttpOptions): Promise<ApiResponse<T>> {
    return request<T>("PUT", path, body, options);
  },

  patch<T>(path: string, body?: unknown, options?: HttpOptions): Promise<ApiResponse<T>> {
    return request<T>("PATCH", path, body, options);
  },

  delete<T>(path: string, options?: HttpOptions): Promise<ApiResponse<T>> {
    return request<T>("DELETE", path, undefined, options);
  },
};
