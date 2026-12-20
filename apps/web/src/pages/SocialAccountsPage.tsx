import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Link2,
  RefreshCw,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import {
  ApiError,
  socialApi,
  type SocialAccount,
  type SocialIdentity,
  type SocialMetric,
} from "../api/client";
import { Alert, Badge, Button, PageHeader } from "../components/ui";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";

function PlatformMark({ platform }: { platform: string }) {
  const value = platform.toLowerCase();
  const mark = value.includes("instagram")
    ? { label: "IG", className: "platform-instagram" }
    : value.includes("youtube")
      ? { label: "YT", className: "platform-youtube" }
      : value.includes("mock-x") || value === "x-like"
        ? { label: "X", className: "platform-x" }
        : { label: "SO", className: "platform-other" };

  return (
    <span
      className={"social-platform-glyph " + mark.className}
      aria-label={platform + " demo provider"}
      title={platform + " demo provider"}
    >
      {mark.label}
    </span>
  );
}

function MetricStrip({ metrics }: { metrics: SocialMetric[] }) {
  return (
    <div className="social-metrics">
      {metrics.map((metric) => (
        <div className="social-metric" key={metric.metric}>
          <span>{metric.metric.replace(/([A-Z])/g, " $1")}</span>
          <strong>
            {metric.value.toLocaleString()}
            {metric.metric === "engagementRate" ? "%" : ""}
          </strong>
        </div>
      ))}
    </div>
  );
}

export function SocialAccountsPage() {
  const { accessToken, refreshAccessToken } = useAuth();
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [identities, setIdentities] = useState<SocialIdentity[]>([]);
  const [metrics, setMetrics] = useState<Record<string, SocialMetric[]>>({});
  const [capabilities, setCapabilities] = useState<{
    publishing: boolean;
    metrics: boolean;
    tokenRefresh: boolean;
    liveApi: boolean;
  } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    let token = accessToken;
    if (!token) token = await refreshAccessToken();
    if (!token) throw new Error("Your session expired. Sign in again.");

    try {
      const [accountResult, providerResult] = await Promise.all([
        socialApi.accounts(token),
        socialApi.providers(token),
      ]);
      setAccounts(accountResult.accounts);
      setIdentities(providerResult.identities);
      setCapabilities(providerResult.capabilities);
      setError("");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        const fresh = await refreshAccessToken();
        if (!fresh) throw cause;
        const [accountResult, providerResult] = await Promise.all([
          socialApi.accounts(fresh),
          socialApi.providers(fresh),
        ]);
        setAccounts(accountResult.accounts);
        setIdentities(providerResult.identities);
        setCapabilities(providerResult.capabilities);
        setError("");
      } else {
        throw cause;
      }
    }
  }, [accessToken, refreshAccessToken]);

  useEffect(() => {
    void load()
      .catch((cause) =>
        setError(
          cause instanceof Error ? cause.message : "Unable to load accounts.",
        ),
      )
      .finally(() => setLoading(false));
  }, [load]);

  async function withToken<T>(action: (token: string) => Promise<T>) {
    let token = accessToken;
    if (!token) token = await refreshAccessToken();
    if (!token) throw new Error("Your session expired.");
    try {
      return await action(token);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        const fresh = await refreshAccessToken();
        if (!fresh) throw cause;
        return action(fresh);
      }
      throw cause;
    }
  }

  async function connect(identity: SocialIdentity) {
    setBusy(identity.externalId);
    setError("");
    try {
      await withToken((token) => socialApi.connect(identity.externalId, token));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Connection failed.");
    } finally {
      setBusy("");
    }
  }

  async function disconnect(account: SocialAccount) {
    setBusy(account.id);
    setError("");
    try {
      await withToken((token) => socialApi.disconnect(account.id, token));
      setMetrics((current) => {
        const next = { ...current };
        delete next[account.id];
        return next;
      });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Disconnect failed.");
    } finally {
      setBusy("");
    }
  }

  async function sync(account: SocialAccount) {
    setBusy(account.id);
    setError("");
    try {
      const result = await withToken((token) =>
        socialApi.metrics(account.id, token),
      );
      setMetrics((current) => ({ ...current, [account.id]: result.metrics }));
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Metrics fetch failed.",
      );
    } finally {
      setBusy("");
    }
  }

  const connectedIds = useMemo(
    () => new Set(accounts.map((account) => account.externalId)),
    [accounts],
  );
  const available = identities.filter(
    (identity) => !connectedIds.has(identity.externalId),
  );

  return (
    <div
      className={
        "social-page " + (accounts.length === 0 ? "social-page-empty" : "")
      }
    >
      <PageHeader
        eyebrow="Integrations"
        title="Social accounts"
        description="Manage connected demo profiles and see exactly which provider capabilities are enabled."
        actions={
          <Button
            variant="outline"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw className={loading ? "animate-spin" : ""} />
            Refresh
          </Button>
        }
      />

      <div className="social-intro-banner">
        <div className="social-intro-icon">
          <ShieldCheck />
        </div>
        <div>
          <strong>Demo provider environment</strong>
          <p>
            These are deterministic mock profiles. No third-party OAuth,
            external tokens or live publishing permissions are active.
          </p>
        </div>
        <Badge tone="warning">Sandbox</Badge>
      </div>

      {error && <Alert>{error}</Alert>}

      <section className="social-section social-section-connected">
        <div className="social-section-heading">
          <div>
            <p className="eyebrow">Connected profiles</p>
            <h2>Your profiles</h2>
            <p>Profiles currently available to your Nexus workspace.</p>
          </div>
          <Badge tone="success">{accounts.length} connected</Badge>
        </div>

        {loading ? (
          <div className="social-account-list">
            {[0, 1].map((item) => (
              <Card className="social-account-card" key={item}>
                <CardContent className="grid gap-4 p-5">
                  <Skeleton className="h-10 w-1/2" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-8 w-40" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <Card className="social-empty-state">
            <CardContent>
              <div className="social-empty-icon">
                <Unplug />
              </div>
              <CardTitle as="h3">No profiles connected yet</CardTitle>
              <CardDescription>
                Choose one of the available demo identities below to populate
                analytics and content planning with realistic sample data.
              </CardDescription>
              <Button asChild variant="outline">
                <a href="#available-profiles">
                  Browse demo profiles <ArrowUpRight />
                </a>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="social-account-list">
            {accounts.map((account) => (
              <Card className="social-account-card" key={account.id}>
                <CardContent>
                  <div className="social-account-heading">
                    <div className="social-account-identity">
                      <span className="social-platform-mark">
                        <PlatformMark platform={account.externalId} />
                      </span>
                      <div>
                        <h3>{account.displayName}</h3>
                        <p>
                          {account.username} <span>·</span> Demo connection
                        </p>
                      </div>
                    </div>
                    <Badge tone="success">
                      <CheckCircle2 /> Connected
                    </Badge>
                  </div>
                  <div className="social-account-meta">
                    <span>Demo provider</span>
                    <span>Read scopes: {account.scopes.join(", ")}</span>
                  </div>
                  <div className="social-account-actions">
                    <Button
                      size="sm"
                      onClick={() => void sync(account)}
                      disabled={busy === account.id}
                    >
                      <RefreshCw
                        className={busy === account.id ? "animate-spin" : ""}
                      />
                      {busy === account.id ? "Fetching…" : "Fetch metrics"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void disconnect(account)}
                      disabled={busy === account.id}
                    >
                      <Unplug />
                      Disconnect
                    </Button>
                  </div>
                  {metrics[account.id] && (
                    <MetricStrip metrics={metrics[account.id]} />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section
        className="social-section social-section-available"
        id="available-profiles"
      >
        <div className="social-section-heading">
          <div>
            <p className="eyebrow">Demo directory</p>
            <h2>Available profiles</h2>
            <p>Add sample identities to test Nexus workflows.</p>
          </div>
          <Badge>{available.length} available</Badge>
        </div>

        <div className="social-account-list social-available-grid">
          {identities.map((identity) => {
            const isConnected = connectedIds.has(identity.externalId);
            return (
              <Card
                className="social-account-card social-identity-card"
                key={identity.externalId}
              >
                <CardContent>
                  <div className="social-account-heading">
                    <span className="social-platform-mark">
                      <PlatformMark platform={identity.externalId} />
                    </span>
                    {isConnected ? (
                      <Badge tone="success">Connected</Badge>
                    ) : (
                      <Badge variant="outline">Available</Badge>
                    )}
                  </div>
                  <div className="social-identity-copy">
                    <h3>{identity.displayName}</h3>
                    <p>{identity.username}</p>
                    <span>{identity.platform}</span>
                  </div>
                  <div className="social-scope-list">
                    {identity.scopes.map((scope) => (
                      <span key={scope}>{scope}</span>
                    ))}
                  </div>
                  <Button
                    className="w-full"
                    variant={isConnected ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => void connect(identity)}
                    disabled={isConnected || busy === identity.externalId}
                  >
                    {busy === identity.externalId ? (
                      <RefreshCw className="animate-spin" />
                    ) : isConnected ? (
                      <CheckCircle2 />
                    ) : (
                      <Link2 />
                    )}
                    {busy === identity.externalId
                      ? "Connecting…"
                      : isConnected
                        ? "Already connected"
                        : "Connect profile"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {capabilities && (
        <Card className="social-capabilities">
          <CardHeader>
            <p className="eyebrow">Provider status</p>
            <CardTitle as="h2">Provider capabilities</CardTitle>
            <CardDescription>
              Current feature flags returned by the mock provider.
            </CardDescription>
          </CardHeader>
          <CardContent className="social-capability-grid">
            {[
              ["Metrics", capabilities.metrics],
              ["Publishing", capabilities.publishing],
              ["Token refresh", capabilities.tokenRefresh],
              ["Live API", capabilities.liveApi],
            ].map(([label, enabled]) => (
              <div className="social-capability" key={String(label)}>
                <span>{String(label)}</span>
                <Badge tone={enabled ? "success" : "warning"}>
                  {enabled ? "Available" : "Disabled"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
