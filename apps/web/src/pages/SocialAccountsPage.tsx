import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { ApiError, socialApi, type SocialAccount, type SocialIdentity, type SocialMetric } from "../api/client";
import { Alert, Badge, Button, PageHeader, Panel } from "../components/ui";

export function SocialAccountsPage() {
  const { accessToken, refreshAccessToken } = useAuth();
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [identities, setIdentities] = useState<SocialIdentity[]>([]);
  const [metrics, setMetrics] = useState<Record<string, SocialMetric[]>>({});
  const [capabilities, setCapabilities] = useState<{ publishing: boolean; metrics: boolean; tokenRefresh: boolean; liveApi: boolean } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [a, p] = await Promise.all([socialApi.accounts(accessToken), socialApi.providers(accessToken)]);
      setAccounts(a.accounts); setIdentities(p.identities); setCapabilities(p.capabilities);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load accounts."); }
  }, [accessToken]);
  useEffect(() => { void load(); }, [load]);
  async function withToken<T>(action: (t: string) => Promise<T>) {
    let t = accessToken;
    if (!t) t = await refreshAccessToken();
    if (!t) throw new Error("Your session expired.");
    try { return await action(t); } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        const fresh = await refreshAccessToken();
        if (!fresh) throw cause;
        return action(fresh);
      }
      throw cause;
    }
  }
  async function connect(identity: SocialIdentity) {
    setBusy(identity.externalId); setError("");
    try { await withToken((t) => socialApi.connect(identity.externalId, t)); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Connection failed."); }
    finally { setBusy(""); }
  }
  async function disconnect(account: SocialAccount) {
    setBusy(account.id); setError("");
    try { await withToken((t) => socialApi.disconnect(account.id, t)); setMetrics((m) => { const next={...m}; delete next[account.id]; return next; }); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Disconnect failed."); }
    finally { setBusy(""); }
  }
  async function sync(account: SocialAccount) {
    setBusy(account.id); setError("");
    try { const result=await withToken((t) => socialApi.metrics(account.id, t)); setMetrics((m) => ({...m,[account.id]:result.metrics})); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Metrics fetch failed."); }
    finally { setBusy(""); }
  }
  const connectedIds = new Set(accounts.map((a) => a.externalId));
  return <>
    <PageHeader eyebrow="PROVIDER INTEGRATION · PHASE 7" title="Social accounts" description="Connect deterministic demo accounts and inspect normalized mock metrics. No real provider OAuth or publishing is active." />
    {error && <Alert>{error}</Alert>}
    <Panel>
      <h2>Connected accounts</h2>
      {accounts.length === 0 && <p className="muted">No accounts connected yet. Connect a mock profile below.</p>}
      <div className="social-account-list">
        {accounts.map((account) => <article className="social-account-card" key={account.id}>
          <div className="social-account-heading"><div><h3>{account.displayName}</h3><p>{account.username} · Mock provider</p></div><Badge tone="success">Connected</Badge></div>
          <p className="muted">Read scopes: {account.scopes.join(", ")}</p>
          <div className="social-actions"><Button size="sm" onClick={() => sync(account)} disabled={busy === account.id}>{busy === account.id ? "Working…" : "Fetch metrics"}</Button><Button size="sm" variant="danger" onClick={() => disconnect(account)} disabled={busy === account.id}>Disconnect</Button></div>
          {metrics[account.id] && <div className="social-metrics">{metrics[account.id].map((m) => <div className="social-metric" key={m.metric}><span>{m.metric}</span><strong>{m.value.toLocaleString()}</strong></div>)}</div>}
        </article>)}
      </div>
    </Panel>
    <Panel>
      <h2>Demo profiles</h2><p className="muted">The mock provider is deterministic and has no OAuth, external network calls, or real tokens.</p>
      <div className="social-account-list">
        {identities.map((identity) => <article className="social-account-card" key={identity.externalId}>
          <div className="social-account-heading"><div><h3>{identity.displayName}</h3><p>{identity.username} · {identity.platform}</p></div>{connectedIds.has(identity.externalId) ? <Badge>Already connected</Badge> : <Badge>Available</Badge>}</div>
          <p className="muted">Requested mock scopes: {identity.scopes.join(", ")}</p>
          <Button size="sm" onClick={() => connect(identity)} disabled={connectedIds.has(identity.externalId) || busy === identity.externalId}>{busy === identity.externalId ? "Connecting…" : "Connect demo account"}</Button>
        </article>)}
      </div>
    </Panel>
    {capabilities && <Panel><h2>Provider capabilities</h2><div className="social-metrics"><div className="social-metric"><span>Metrics</span><strong>{capabilities.metrics ? "Available" : "Unavailable"}</strong></div><div className="social-metric"><span>Publishing</span><strong>{capabilities.publishing ? "Available" : "Disabled"}</strong></div><div className="social-metric"><span>Token refresh</span><strong>{capabilities.tokenRefresh ? "Available" : "Disabled"}</strong></div><div className="social-metric"><span>Live API</span><strong>{capabilities.liveApi ? "Available" : "Not connected"}</strong></div></div></Panel>}
  </>;
}
