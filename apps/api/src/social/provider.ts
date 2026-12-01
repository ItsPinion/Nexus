export type ProviderName = "mock";
export type MockIdentity = { externalId: string; displayName: string; username: string; scopes: string[]; platform: string };
export type ProviderMetric = { metric: string; value: number; capturedAt: string };
export type ProviderAdapter = {
  listDemoIdentities(): MockIdentity[];
  getMetrics(externalId: string): ProviderMetric[];
  capabilities(): { publishing: boolean; metrics: boolean; tokenRefresh: boolean; liveApi: boolean };
};
const demoProfiles: MockIdentity[] = [
  { externalId: "mock-instagram-01", displayName: "Studio Aurora", username: "@studioaurora", scopes: ["profile.read", "metrics.read"], platform: "Instagram-like" },
  { externalId: "mock-youtube-01", displayName: "Aurora Studio", username: "@aurorastudio", scopes: ["profile.read", "metrics.read"], platform: "YouTube-like" },
  { externalId: "mock-x-01", displayName: "Aurora Updates", username: "@auroraupdates", scopes: ["profile.read", "metrics.read"], platform: "X-like" },
];
const fixtureMetrics: Record<string, ProviderMetric[]> = {
  "mock-instagram-01": [{ metric: "followers", value: 12480, capturedAt: "2026-11-30T12:00:00.000Z" }, { metric: "engagementRate", value: 4.2, capturedAt: "2026-11-30T12:00:00.000Z" }, { metric: "posts", value: 186, capturedAt: "2026-11-30T12:00:00.000Z" }],
  "mock-youtube-01": [{ metric: "subscribers", value: 8260, capturedAt: "2026-11-30T12:00:00.000Z" }, { metric: "views", value: 221400, capturedAt: "2026-11-30T12:00:00.000Z" }, { metric: "videos", value: 74, capturedAt: "2026-11-30T12:00:00.000Z" }],
  "mock-x-01": [{ metric: "followers", value: 3140, capturedAt: "2026-11-30T12:00:00.000Z" }, { metric: "posts", value: 620, capturedAt: "2026-11-30T12:00:00.000Z" }, { metric: "engagementRate", value: 2.1, capturedAt: "2026-11-30T12:00:00.000Z" }],
};
export const mockProvider: ProviderAdapter = {
  listDemoIdentities: () => demoProfiles.map((p) => ({ ...p, scopes: [...p.scopes] })),
  getMetrics: (externalId) => (fixtureMetrics[externalId] ?? []).map((m) => ({ ...m })),
  capabilities: () => ({ publishing: false, metrics: true, tokenRefresh: false, liveApi: false }),
};
