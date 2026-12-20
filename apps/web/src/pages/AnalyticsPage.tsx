import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  BarChart3,
  CircleHelp,
  RefreshCw,
  Users,
  Video,
  Waypoints,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "../auth/AuthContext";
import {
  ApiError,
  socialApi,
  type SocialAccount,
  type SocialMetric,
} from "../api/client";
import { Alert, Badge, Button, PageHeader, Panel } from "../components/ui";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";

type AccountMetrics = { account: SocialAccount; metrics: SocialMetric[] };

function formatNumber(value: number) {
  return new Intl.NumberFormat(undefined, {
    notation: value >= 100000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

const chartTooltipStyle = {
  background: "#111827",
  border: "1px solid #34415d",
  borderRadius: 12,
  color: "#f8fafc",
  boxShadow: "0 16px 40px #0007",
};

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="analytics-tooltip" style={chartTooltipStyle}>
      <span>{label}</span>
      {payload.map((item) => (
        <div key={item.name}>
          <i style={{ background: item.color }} />
          <strong>{formatNumber(item.value)}</strong>
          <small>{item.name}</small>
        </div>
      ))}
    </div>
  );
}

export function AnalyticsPage() {
  const { accessToken, refreshAccessToken } = useAuth();
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [snapshots, setSnapshots] = useState<AccountMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const getToken = useCallback(
    async () => accessToken || (await refreshAccessToken()),
    [accessToken, refreshAccessToken],
  );

  const loadAccounts = useCallback(async () => {
    const token = await getToken();
    if (!token) throw new Error("Session expired. Sign in again.");
    const result = await socialApi.accounts(token);
    setAccounts(result.accounts);
  }, [getToken]);

  useEffect(() => {
    void loadAccounts()
      .catch((cause) =>
        setError(
          cause instanceof Error ? cause.message : "Failed to load accounts.",
        ),
      )
      .finally(() => setLoading(false));
  }, [loadAccounts]);

  async function refreshMetrics() {
    setRefreshing(true);
    setError("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Session expired. Sign in again.");
      const result = await socialApi.accounts(token);
      setAccounts(result.accounts);
      const items = await Promise.all(
        result.accounts.map(async (account) => {
          let metrics: SocialMetric[];
          try {
            metrics = (await socialApi.metrics(account.id, token)).metrics;
          } catch (cause) {
            if (cause instanceof ApiError && cause.status === 401) {
              const fresh = await refreshAccessToken();
              if (!fresh) throw cause;
              metrics = (await socialApi.metrics(account.id, fresh)).metrics;
            } else {
              throw cause;
            }
          }
          return { account, metrics };
        }),
      );
      setSnapshots(items);
      setLastUpdated(new Date().toISOString());
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to fetch metrics.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  const totals = useMemo(() => {
    const sum = (names: string[]) =>
      snapshots.reduce(
        (acc, item) =>
          acc +
          item.metrics
            .filter((metric) => names.includes(metric.metric))
            .reduce((n, metric) => n + metric.value, 0),
        0,
      );
    const followers = sum(["followers", "subscribers"]);
    const engagement = snapshots.flatMap((snapshot) =>
      snapshot.metrics
        .filter((metric) => metric.metric === "engagementRate")
        .map((metric) => metric.value),
    );
    const avgEngagement = engagement.length
      ? engagement.reduce((a, b) => a + b, 0) / engagement.length
      : null;
    const content = sum(["posts", "videos"]);
    return {
      followers,
      avgEngagement,
      content,
      connected: accounts.length,
    };
  }, [snapshots, accounts.length]);

  const audienceData = snapshots.map((snapshot) => ({
    account: snapshot.account.displayName,
    audience: snapshot.metrics
      .filter((metric) => ["followers", "subscribers"].includes(metric.metric))
      .reduce((acc, metric) => acc + metric.value, 0),
  }));
  const engagementData = snapshots.flatMap((snapshot) =>
    snapshot.metrics
      .filter((metric) => metric.metric === "engagementRate")
      .map((metric) => ({
        account: snapshot.account.displayName,
        rate: metric.value,
      })),
  );
  const contentData = snapshots.map((snapshot) => ({
    account: snapshot.account.displayName,
    content: snapshot.metrics
      .filter((metric) => ["posts", "videos"].includes(metric.metric))
      .reduce((acc, metric) => acc + metric.value, 0),
  }));

  return (
    <div className="analytics-page">
      <PageHeader
        eyebrow="Performance overview"
        title="Analytics"
        description="Review clearly labelled sample audience and activity metrics from connected demo profiles."
        actions={
          <Button
            onClick={refreshMetrics}
            disabled={refreshing || accounts.length === 0}
          >
            <RefreshCw className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Fetching…" : "Refresh snapshots"}
          </Button>
        }
      />

      <div className="analytics-notice">
        <div className="analytics-notice-icon">
          <CircleHelp />
        </div>
        <div>
          <strong>Demo data environment</strong>
          <p>
            Values are deterministic mock-provider snapshots, not live social
            network statistics. No historical trend or growth rate is inferred.
          </p>
        </div>
        <Badge tone="warning">Mock data</Badge>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <div className="analytics-kpi-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card className="analytics-stat-card" key={index}>
              <CardContent className="grid gap-3 p-5">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-3 w-36" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : accounts.length === 0 ? (
        <Card className="analytics-empty-card">
          <CardContent className="analytics-empty-content">
            <div className="analytics-empty-icon">
              <Waypoints />
            </div>
            <p className="eyebrow">No data sources</p>
            <CardTitle as="h2">
              Connect a demo profile to see sample metrics
            </CardTitle>
            <CardDescription>
              Choose a sample profile to populate this view. The resulting
              numbers are deterministic demo snapshots, not live social data.
            </CardDescription>
            <Button asChild>
              <a href="/accounts">Browse demo profiles</a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="analytics-kpi-grid">
            <Card className="analytics-stat-card stat-violet">
              <CardContent>
                <div className="analytics-stat-top">
                  <span>Connected accounts</span>
                  <span className="analytics-stat-icon">
                    <Waypoints />
                  </span>
                </div>
                <strong>{totals.connected}</strong>
                <small>Demo provider profiles</small>
              </CardContent>
            </Card>
            <Card className="analytics-stat-card stat-cyan">
              <CardContent>
                <div className="analytics-stat-top">
                  <span>Combined audience</span>
                  <span className="analytics-stat-icon">
                    <Users />
                  </span>
                </div>
                <strong>{formatNumber(totals.followers)}</strong>
                <small>Followers and subscribers</small>
              </CardContent>
            </Card>
            <Card className="analytics-stat-card stat-emerald">
              <CardContent>
                <div className="analytics-stat-top">
                  <span>Avg. engagement rate</span>
                  <span className="analytics-stat-icon">
                    <Activity />
                  </span>
                </div>
                <strong>
                  {totals.avgEngagement === null
                    ? "—"
                    : totals.avgEngagement.toFixed(2) + "%"}
                </strong>
                <small>Mean of available snapshots</small>
              </CardContent>
            </Card>
            <Card className="analytics-stat-card stat-amber">
              <CardContent>
                <div className="analytics-stat-top">
                  <span>Content count</span>
                  <span className="analytics-stat-icon">
                    <Video />
                  </span>
                </div>
                <strong>{formatNumber(totals.content)}</strong>
                <small>Posts and videos reported</small>
              </CardContent>
            </Card>
          </div>

          {snapshots.length === 0 ? (
            <Card className="analytics-empty-snapshots">
              <CardContent>
                <div className="analytics-chart-placeholder">
                  <BarChart3 />
                  <div>
                    <strong>Your charts are ready</strong>
                    <p>
                      Refresh snapshots to populate the charts with demo
                      metrics.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="analytics-chart-grid">
                <Card className="analytics-chart-panel">
                  <CardHeader className="analytics-chart-header">
                    <div>
                      <p className="eyebrow">AUDIENCE</p>
                      <CardTitle as="h2">Audience by account</CardTitle>
                      <CardDescription>
                        Followers and subscribers
                      </CardDescription>
                    </div>
                    <Badge variant="outline">Snapshot</Badge>
                  </CardHeader>
                  <CardContent className="analytics-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={audienceData}
                        margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid
                          vertical={false}
                          stroke="var(--chart-grid)"
                          strokeDasharray="4 6"
                        />
                        <XAxis
                          dataKey="account"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "var(--chart-label)", fontSize: 11 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "var(--chart-label)", fontSize: 11 }}
                        />
                        <Tooltip
                          content={<ChartTooltip />}
                          cursor={{ fill: "rgba(168, 150, 255, .08)" }}
                        />
                        <Bar
                          dataKey="audience"
                          name="Audience"
                          fill="#a78bfa"
                          radius={[7, 7, 2, 2]}
                          maxBarSize={48}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="analytics-chart-panel">
                  <CardHeader className="analytics-chart-header">
                    <div>
                      <p className="eyebrow">ENGAGEMENT</p>
                      <CardTitle as="h2">Engagement rate</CardTitle>
                      <CardDescription>
                        Accounts reporting a rate
                      </CardDescription>
                    </div>
                    <Badge variant="outline">Snapshot</Badge>
                  </CardHeader>
                  <CardContent className="analytics-chart">
                    {engagementData.length === 0 ? (
                      <div className="analytics-no-metric">
                        <Activity />
                        <span>No engagement-rate metric reported.</span>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={engagementData}
                          margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                        >
                          <CartesianGrid
                            vertical={false}
                            stroke="var(--chart-grid)"
                            strokeDasharray="4 6"
                          />
                          <XAxis
                            dataKey="account"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "var(--chart-label)", fontSize: 11 }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "var(--chart-label)", fontSize: 11 }}
                          />
                          <Tooltip
                            content={<ChartTooltip />}
                            cursor={{ fill: "rgba(84, 218, 190, .08)" }}
                          />
                          <Bar
                            dataKey="rate"
                            name="Rate (%)"
                            fill="#5ddcc1"
                            radius={[7, 7, 2, 2]}
                            maxBarSize={48}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card className="analytics-chart-panel analytics-content-chart">
                <CardHeader className="analytics-chart-header">
                  <div>
                    <p className="eyebrow">PUBLISHING ACTIVITY</p>
                    <CardTitle as="h2">Content count</CardTitle>
                    <CardDescription>
                      Posts and videos reported by demo providers
                    </CardDescription>
                  </div>
                  <Badge variant="outline">Snapshot</Badge>
                </CardHeader>
                <CardContent className="analytics-chart analytics-chart-short">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={contentData}
                      margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        vertical={false}
                        stroke="var(--chart-grid)"
                        strokeDasharray="4 6"
                      />
                      <XAxis
                        dataKey="account"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "var(--chart-label)", fontSize: 11 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "var(--chart-label)", fontSize: 11 }}
                      />
                      <Tooltip
                        content={<ChartTooltip />}
                        cursor={{ fill: "rgba(251, 191, 36, .08)" }}
                      />
                      <Bar
                        dataKey="content"
                        name="Content"
                        fill="#f4bd65"
                        radius={[7, 7, 2, 2]}
                        maxBarSize={48}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="analytics-details-card">
                <CardHeader className="analytics-chart-header">
                  <div>
                    <p className="eyebrow">SOURCE BREAKDOWN</p>
                    <CardTitle as="h2">Metric details</CardTitle>
                    <CardDescription>
                      Values returned by each connected demo profile
                    </CardDescription>
                  </div>
                  <Badge variant="outline">{snapshots.length} profiles</Badge>
                </CardHeader>
                <CardContent className="analytics-details">
                  {snapshots.map((snapshot) => (
                    <article
                      className="analytics-detail-row"
                      key={snapshot.account.id}
                    >
                      <div className="analytics-detail-account">
                        <span className="analytics-detail-avatar">
                          {snapshot.account.displayName
                            .slice(0, 1)
                            .toUpperCase()}
                        </span>
                        <div>
                          <strong>{snapshot.account.displayName}</strong>
                          <small>{snapshot.account.username}</small>
                        </div>
                      </div>
                      <div className="analytics-detail-values">
                        {snapshot.metrics.map((metric) => (
                          <span key={metric.metric}>
                            <small>{metric.metric}</small>
                            <strong>
                              {formatNumber(metric.value)}
                              {metric.metric === "engagementRate" ? "%" : ""}
                            </strong>
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}

      <div className="analytics-footer-note">
        <span>
          <CircleHelp />
        </span>
        <p>
          {lastUpdated
            ? "Last fetched " + new Date(lastUpdated).toLocaleString() + ". "
            : ""}
          No historical trend, growth rate or date comparison is inferred from
          these single-point mock snapshots.
        </p>
      </div>
    </div>
  );
}
