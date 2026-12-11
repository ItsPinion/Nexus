const API_URL = (
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "http://localhost:3000" : "")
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
  forgotPassword: (email: string) =>
    apiRequest<{ message: string }>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, password: string) =>
    apiRequest<{ passwordReset: boolean }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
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

export type SocialIdentity = {
  externalId: string;
  displayName: string;
  username: string;
  scopes: string[];
  platform: string;
};
export type SocialAccount = {
  id: string;
  provider: string;
  externalId: string;
  displayName: string;
  username: string;
  scopes: string[];
  connectedAt: string;
  lastSyncedAt: string | null;
};
export type SocialMetric = {
  metric: string;
  value: number;
  capturedAt: string;
};
export const socialApi = {
  providers: (token: string) =>
    apiRequest<{
      provider: string;
      identities: SocialIdentity[];
      capabilities: {
        publishing: boolean;
        metrics: boolean;
        tokenRefresh: boolean;
        liveApi: boolean;
      };
    }>("/api/v1/social/providers", {}, token),
  accounts: (token: string) =>
    apiRequest<{ accounts: SocialAccount[] }>(
      "/api/v1/social/accounts",
      {},
      token,
    ),
  connect: (externalId: string, token: string) =>
    apiRequest<{ connected: boolean; account: SocialIdentity }>(
      "/api/v1/social/connect",
      { method: "POST", body: JSON.stringify({ externalId }) },
      token,
    ),
  disconnect: (id: string, token: string) =>
    apiRequest<{ disconnected: boolean }>(
      "/api/v1/social/accounts/" + id,
      { method: "DELETE" },
      token,
    ),
  metrics: (id: string, token: string) =>
    apiRequest<{ metrics: SocialMetric[]; source: string; fetchedAt: string }>(
      "/api/v1/social/accounts/" + id + "/metrics",
      {},
      token,
    ),
};

export type ContentPost = {
  id: string;
  title: string;
  body: string;
  imageUrl: string | null;
  status: "draft" | "planned";
  targets: string[];
  plannedAt: string | null;
  timezone: string;
  createdAt: string;
  updatedAt: string;
};
export const contentApi = {
  list: (token: string) =>
    apiRequest<{ posts: ContentPost[] }>("/api/v1/content", {}, token),
  create: (
    payload: {
      title: string;
      body: string;
      imageUrl: string | null;
      targets: string[];
      plannedAt: string | null;
      timezone: string;
    },
    token: string,
  ) =>
    apiRequest<{ post: ContentPost }>(
      "/api/v1/content",
      { method: "POST", body: JSON.stringify(payload) },
      token,
    ),
  update: (
    id: string,
    payload: {
      title: string;
      body: string;
      imageUrl: string | null;
      targets: string[];
      plannedAt: string | null;
      timezone: string;
    },
    token: string,
  ) =>
    apiRequest<{ post: ContentPost }>(
      `/api/v1/content/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) },
      token,
    ),
  delete: (id: string, token: string) =>
    apiRequest<{ deleted: boolean }>(
      `/api/v1/content/${id}`,
      { method: "DELETE" },
      token,
    ),
};

export type PublishingJob = {
  id: string;
  postId: string;
  status: "queued" | "processing" | "succeeded" | "failed" | "cancelled";
  scheduledAt: string;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  attemptHistory: Array<{
    id: string;
    attemptNumber: number;
    result: string;
    startedAt: string;
    finishedAt: string | null;
    safeError: string | null;
  }>;
};
export const publishingApi = {
  list: (token: string) =>
    apiRequest<{ jobs: PublishingJob[] }>("/api/v1/publishing/jobs", {}, token),
  schedule: (postId: string, token: string) =>
    apiRequest<{ job: PublishingJob }>(
      `/api/v1/publishing/schedule/${postId}`,
      { method: "POST" },
      token,
    ),
  cancel: (id: string, token: string) =>
    apiRequest<{ cancelled: boolean }>(
      `/api/v1/publishing/jobs/${id}/cancel`,
      { method: "POST" },
      token,
    ),
  retry: (id: string, token: string) =>
    apiRequest<{ retried: boolean }>(
      `/api/v1/publishing/jobs/${id}/retry`,
      { method: "POST" },
      token,
    ),
};
