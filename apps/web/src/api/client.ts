const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/$/, "");

type ApiSuccess<T> = { data: T; meta?: { requestId: string } };
type ApiFailure = {
  error: {
    code: string;
    message: string;
    details?: unknown[];
    requestId?: string;
  };
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown[];
  readonly requestId?: string;
  constructor(
    message: string,
    status: number,
    code = "REQUEST_FAILED",
    details: unknown[] = [],
    requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the Nexus API. Check your connection and try again.",
      0,
      "NETWORK_ERROR",
    );
  }
  const payload = (await response.json().catch(() => null)) as
    ApiSuccess<T> | ApiFailure | null;
  if (!response.ok || !payload || !("data" in payload)) {
    const failure = payload && "error" in payload ? payload.error : undefined;
    throw new ApiError(
      failure?.message || "The request could not be completed.",
      response.status,
      failure?.code,
      failure?.details,
      failure?.requestId,
    );
  }
  return payload.data;
}

export type User = {
  id: string;
  email: string;
  displayName: string;
  role: "user" | "admin";
};
export type SessionPayload = {
  user: User;
  accessToken: string;
  tokenType: "Bearer";
  expiresAt: string;
};

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<SessionPayload>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (displayName: string, email: string, password: string) =>
    apiRequest<{ user: User }>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({ displayName, email, password }),
    }),
  refresh: () =>
    apiRequest<SessionPayload>("/api/v1/auth/refresh", { method: "POST" }),
  logout: () =>
    apiRequest<{ loggedOut: boolean }>("/api/v1/auth/logout", {
      method: "POST",
    }),
  updateProfile: (displayName: string, accessToken: string) =>
    apiRequest<{ user: User }>(
      "/api/v1/users/me",
      { method: "PATCH", body: JSON.stringify({ displayName }) },
      accessToken,
    ),
};
