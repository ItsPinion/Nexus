import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { ApiError, socialApi, type SocialAccount, type SocialMetric } from "../api/client";
import { Alert, Button, PageHeader, Panel } from "../components/ui";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type AccountMetrics = { account: SocialAccount; metrics: SocialMetric[] };
function formatNumber(value: number) { return new Intl.NumberFormat(undefined, { notation: value >= 100000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value); }
export function AnalyticsPage() {
  const { accessToken, refreshAccessToken } = useAuth();
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [snapshots, setSnapshots] = useState<AccountMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const getToken = useCallback(async () => accessToken || await refreshAccessToken(), [accessToken, refreshAccessToken]);
  const loadAccounts = useCallback(async () => {
    const token = await getToken(); if (!token) throw new Error("Session expired.");
    const result = await socialApi.accounts(token); setAccounts(result.accounts);
  }, [getToken]);
  useEffect(() => { void loadAccounts().catch((e) => setError(e instanceof Error ? e.message : "Failed to load accounts.")).finally(() => setLoading(false)); }, [loadAccounts]);
  async function refreshMetrics() {
    setRefreshing(true); setError("");
    try {
      const token = await getToken(); if (!token) throw new Error("Session expired.");
      const result = await socialApi.accounts(token);
      setAccounts(result.accounts);
      const items = await Promise.all(result.accounts.map(async (account) => {
        let metrics;
        try { metrics = (await socialApi.metrics(account.id, token)).metrics; }
        catch (cause) {
          if (cause instanceof ApiError && cause.status === 401) {
            const fresh = await refreshAccessToken(); if (!fresh) throw cause;
            metrics = (await socialApi.metrics(account.id, fresh)).metrics;
          } else throw cause;
        }
        return { account, metrics };
      }));
      setSnapshots(items); setLastUpdated(new Date().toISOString());
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to fetch metrics."); }
    finally { setRefreshing(false); }
  }
  const totals = useMemo(() => {
    const sum = (names: string[]) => snapshots.reduce((acc, item) => acc + item.metrics.filter((m) => names.includes(m.metric)).reduce((n,m)=>n+m.value,0),0);
    const followers = sum(["followers","subscribers"]);
    const engagement = snapshots.flatMap((s) => s.metrics.filter((m)=>m.metric==="engagementRate").map((m)=>m.value));
    const avgEngagement = engagement.length ? engagement.reduce((a,b)=>a+b,0)/engagement.length : null;
    const content = sum(["posts","videos"]);
    return { followers, avgEngagement, content, connected: accounts.length };
  }, [snapshots, accounts.length]);
  const audienceData = snapshots.map((s) => ({ account: s.account.displayName, audience: s.metrics.filter((m)=>["followers","subscribers"].includes(m.metric)).reduce((a,m)=>a+m.value,0) }));
  const engagementData = snapshots.flatMap((s) => s.metrics.filter((m)=>m.metric==="engagementRate").map((m)=>({account:s.account.displayName, rate:m.value})));
  const contentData = snapshots.map((s) => ({ account:s.account.displayName, content:s.metrics.filter((m)=>["posts","videos"].includes(m.metric)).reduce((a,m)=>a+m.value,0) }));
  return <>
    <PageHeader eyebrow="SOCIAL PERFORMANCE · PHASE 8" title="Analytics" description="A unified overview of audience and activity across your connected mock accounts. Metrics are fixture data, not live social statistics." actions={<Button onClick={refreshMetrics} disabled={refreshing||accounts.length===0}>{refreshing ? "Fetching…" : "Fetch all metrics"}</Button>} />
    {error && <Alert>{error}</Alert>}
    {loading ? <Panel><p className="muted">Loading connected accounts…</p></Panel> : accounts.length===0 ? <Panel><div className="analytics-empty"><h2>Connect an account to start</h2><p className="muted">Analytics is populated from connected accounts. Add demo accounts first.</p><Button onClick={()=>location.assign("/accounts")}>Manage social accounts</Button></div></Panel> : <>
      <div className="analytics-kpi-grid">
        <Panel><div className="analytics-kpi"><span>Connected accounts</span><strong>{totals.connected}</strong><small>Mock provider</small></div></Panel>
        <Panel><div className="analytics-kpi"><span>Combined audience</span><strong>{formatNumber(totals.followers)}</strong><small>Followers + subscribers</small></div></Panel>
        <Panel><div className="analytics-kpi"><span>Avg. engagement rate</span><strong>{totals.avgEngagement===null?"—":totals.avgEngagement.toFixed(2)+"%"}</strong><small>Mean of available fixtures</small></div></Panel>
        <Panel><div className="analytics-kpi"><span>Content count</span><strong>{formatNumber(totals.content)}</strong><small>Posts + videos reported</small></div></Panel>
      </div>
      {snapshots.length===0 ? <Panel><p className="muted">Fetch metrics to populate the dashboard.</p></Panel> : <>
        <div className="analytics-chart-grid">
          <Panel className="analytics-chart-panel"><div className="analytics-chart-title"><h2>Audience by account</h2><p className="muted">Followers and subscribers</p></div><div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={audienceData}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="account" tick={{fill:"var(--muted)",fontSize:11}}/><YAxis tick={{fill:"var(--muted)",fontSize:11}}/><Tooltip/><Bar dataKey="audience" name="Audience" fill="#a78bfa" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></Panel>
          <Panel className="analytics-chart-panel"><div className="analytics-chart-title"><h2>Engagement rate</h2><p className="muted">Accounts reporting a rate</p></div>{engagementData.length===0?<p className="muted">No engagement-rate metric reported.</p>:<div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={engagementData}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="account" tick={{fill:"var(--muted)",fontSize:11}}/><YAxis tick={{fill:"var(--muted)",fontSize:11}}/><Tooltip formatter={(v)=>String(v)+"%"}/><Bar dataKey="rate" name="Rate (%)" fill="#86efac" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>}</Panel>
        </div>
        <Panel className="analytics-chart-panel"><div className="analytics-chart-title"><h2>Published content count</h2><p className="muted">Posts and videos as reported by fixtures</p></div><div className="analytics-chart analytics-chart-short"><ResponsiveContainer width="100%" height="100%"><BarChart data={contentData}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/><XAxis dataKey="account" tick={{fill:"var(--muted)",fontSize:11}}/><YAxis tick={{fill:"var(--muted)",fontSize:11}}/><Tooltip/><Bar dataKey="content" name="Content" fill="#fbbf24" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></Panel>
        <Panel><h2>Metric details</h2><div className="analytics-details">{snapshots.map((s)=> <article className="analytics-detail-row" key={s.account.id}><div><strong>{s.account.displayName}</strong><p className="muted">{s.account.username}</p></div><div className="analytics-detail-values">{s.metrics.map((m)=><span key={m.metric}><small>{m.metric}</small><strong>{formatNumber(m.value)}{m.metric==="engagementRate"?"%":""}</strong></span>)}</div></article>)}</div></Panel>
      </>}
    </>}
    <p className="analytics-footnote">No historical trend, growth rate or date comparison is inferred from these single-point mock snapshots. {lastUpdated&&"Dashboard fetched "+new Date(lastUpdated).toLocaleString()+"."}</p>
  </>;
}
