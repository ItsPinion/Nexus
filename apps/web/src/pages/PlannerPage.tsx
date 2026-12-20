import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Panel, Alert } from "../components/ui";
import { Badge } from "../components/ui";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Checkbox } from "../components/ui/checkbox";
import { Label } from "../components/ui/label";
import {
  contentApi,
  socialApi,
  publishingApi,
  type ContentPost,
  type SocialAccount,
  type PublishingJob,
} from "../api/client";
import { useAuth } from "../auth/AuthContext";

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const empty = {
  title: "",
  body: "",
  imageUrl: "",
  targets: [] as string[],
  plannedAt: "",
};
function localInput(date: Date) {
  const p = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return p.toISOString().slice(0, 16);
}
function fmt(date: string, timeZone: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(date));
}
export function PlannerPage() {
  const { accessToken, refreshAccessToken } = useAuth();
  const [posts, setPosts] = useState<ContentPost[]>([]);
  const [jobs, setJobs] = useState<PublishingJob[]>([]);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [form, setForm] = useState({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(new Date());
  const [calendarExpanded, setCalendarExpanded] = useState(false);
  const token = accessToken;
  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [p, a, j] = await Promise.all([
        contentApi.list(token),
        socialApi.accounts(token),
        publishingApi.list(token),
      ]);
      setPosts(p.posts);
      setAccounts(a.accounts);
      setJobs(j.jobs);
    } catch (e) {
      const t = await refreshAccessToken();
      if (t) {
        try {
          const [p, a, j] = await Promise.all([
            contentApi.list(t),
            socialApi.accounts(t),
            publishingApi.list(t),
          ]);
          setPosts(p.posts);
          setAccounts(a.accounts);
          setJobs(j.jobs);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Unable to load planner.",
          );
        }
      } else
        setError(e instanceof Error ? e.message : "Unable to load planner.");
    } finally {
      setLoading(false);
    }
  }, [token, refreshAccessToken]);
  useEffect(() => {
    void load();
  }, [load]);
  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [month]);
  const visiblePosts = useMemo(() => posts.filter((p) => p.plannedAt), [posts]);
  function edit(p: ContentPost) {
    setEditing(p.id);
    setForm({
      title: p.title,
      body: p.body,
      imageUrl: p.imageUrl || "",
      targets: p.targets,
      plannedAt: p.plannedAt ? localInput(new Date(p.plannedAt)) : "",
    });
  }
  function reset() {
    setEditing(null);
    setForm({ ...empty });
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: form.title,
        body: form.body,
        imageUrl: form.imageUrl.trim() || null,
        targets: form.targets,
        plannedAt: form.plannedAt
          ? new Date(form.plannedAt).toISOString()
          : null,
        timezone: zone,
      };
      if (editing) await contentApi.update(editing, payload, token);
      else await contentApi.create(payload, token);
      reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }
  async function queue(postId: string) {
    if (!token) return;
    try {
      await publishingApi.schedule(postId, token);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Queue failed.");
    }
  }
  async function cancelJob(id: string) {
    if (!token) return;
    try {
      await publishingApi.cancel(id, token);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cancel failed.");
    }
  }
  async function retryJob(id: string) {
    if (!token) return;
    try {
      await publishingApi.retry(id, token);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Retry failed.");
    }
  }
  async function remove(id: string) {
    if (!token) return;
    try {
      await contentApi.delete(id, token);
      if (editing === id) reset();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed.");
    }
  }
  const targetName = (id: string) =>
    accounts.find((a) => a.id === id)?.displayName || "Unavailable account";
  return (
    <div className="planner-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Content management</p>
          <h1>Content planner</h1>
          <p className="page-description">
            Write, organize, preview and plan text posts with optional external
            image links. Planning does not publish content.
          </p>
        </div>
        {editing ? (
          <Button variant="outline" onClick={reset}>
            Cancel edit
          </Button>
        ) : null}
      </header>
      {error && <Alert>{error}</Alert>}
      <Panel className="planner-editor">
        <h2>{editing ? "Edit post" : "Create a draft"}</h2>
        <form onSubmit={save} className="planner-form">
          <div className="planner-field">
            <Label htmlFor="planner-title">
              Title <span>(optional)</span>
            </Label>
            <Input
              id="planner-title"
              maxLength={200}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Campaign or internal label"
            />
          </div>
          <div className="planner-field">
            <Label htmlFor="planner-body">Post text</Label>
            <Textarea
              id="planner-body"
              required
              maxLength={5000}
              rows={6}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Write your post…"
            />
          </div>
          <div className="planner-counter">
            {form.body.length}/5000 characters
          </div>
          <div className="planner-field">
            <Label htmlFor="planner-image-url">
              External image URL <span>(optional)</span>
            </Label>
            <Input
              id="planner-image-url"
              type="url"
              maxLength={2048}
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="https://example.com/image.jpg"
            />
            <p className="planner-field-note">
              Nexus stores the URL, not the image file. The link must be
              publicly reachable.
            </p>
          </div>
          <fieldset>
            <legend>Target accounts</legend>
            {accounts.length === 0 ? (
              <p className="muted">
                Connect mock accounts in Social accounts to select targets.
                Drafts can be created without targets.
              </p>
            ) : (
              accounts.map((a) => (
                <label className="planner-target" key={a.id}>
                  <Checkbox
                    checked={form.targets.includes(a.id)}
                    onCheckedChange={(checked) =>
                      setForm({
                        ...form,
                        targets:
                          checked === true
                            ? [...form.targets, a.id]
                            : form.targets.filter((x) => x !== a.id),
                      })
                    }
                  />
                  <span>
                    {a.displayName}
                    <small>{a.username}</small>
                  </span>
                </label>
              ))
            )}
          </fieldset>
          <div className="planner-field">
            <Label htmlFor="planner-date">
              Planner date and time <span>(optional)</span>
            </Label>
            <Input
              id="planner-date"
              type="datetime-local"
              value={form.plannedAt}
              onChange={(e) => setForm({ ...form, plannedAt: e.target.value })}
            />
            <p className="planner-field-note">
              Displayed in {zone}. Adding a date marks this post as planned, not
              scheduled for automatic publishing.
            </p>
          </div>
          <div className="planner-actions">
            <Button
              type="submit"
              variant="primary"
              disabled={saving || !form.body.trim()}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Save draft"}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" onClick={reset}>
                Cancel edit
              </Button>
            )}
          </div>
        </form>
        <div className="planner-preview">
          <h3>Preview</h3>
          {form.title && <strong>{form.title}</strong>}
          <p>{form.body || "Your post text will appear here."}</p>
          {form.imageUrl && (
            <div className="planner-image-preview">
              <img
                src={form.imageUrl}
                alt="External post preview"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          )}
          <small>
            {form.targets.length
              ? form.targets.map(targetName).join(" · ")
              : "No targets selected"}
          </small>
        </div>
      </Panel>
      <Panel className="planner-calendar">
        <div className="planner-calendar-head">
          <div>
            <h2>Calendar</h2>
            <p className="muted">
              Drafts with a planner date are shown on their date.
            </p>
          </div>
          <div className="planner-month-nav">
            <Button
              size="sm"
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
              }
            >
              ←
            </Button>
            <strong>
              {month.toLocaleDateString(undefined, {
                month: "long",
                year: "numeric",
              })}
            </strong>
            <Button
              size="sm"
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
              }
            >
              →
            </Button>
            <Button
              size="sm"
              variant="outline"
              aria-expanded={calendarExpanded}
              onClick={() => setCalendarExpanded((expanded) => !expanded)}
            >
              {calendarExpanded ? "Hide month" : "Show month"}
            </Button>
          </div>
        </div>
        {calendarExpanded ? (
          <div className="planner-grid">
            <div className="planner-weekdays">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="planner-days">
              {days.map((d) => {
                const key = d.toDateString();
                const items = visiblePosts.filter(
                  (p) => new Date(p.plannedAt!).toDateString() === key,
                );
                return (
                  <div
                    className={`planner-day ${d.getMonth() !== month.getMonth() ? "outside" : ""}`}
                    key={key}
                  >
                    <span className="planner-day-number">{d.getDate()}</span>
                    {items.map((p) => (
                      <button
                        className="planner-event"
                        key={p.id}
                        onClick={() => edit(p)}
                        title="Edit planned draft"
                      >
                        {p.title || p.body.slice(0, 30)}
                        <small>Draft · {p.targets.length} target(s)</small>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="planner-calendar-collapsed">
            {visiblePosts.length === 0
              ? "No planned dates yet. Add a date to a draft, then show the calendar to review it."
              : String(visiblePosts.length) +
                " planned item(s) saved. Show the month to review their dates."}
          </p>
        )}
      </Panel>
      <Panel>
        <h2>Publishing queue</h2>
        {jobs.length === 0 ? (
          <p className="muted">No jobs queued.</p>
        ) : (
          jobs.map((j) => (
            <article className="planner-post" key={j.id}>
              <div className="planner-post-main">
                <div className="planner-post-title">
                  <strong>
                    {posts.find((p) => p.id === j.postId)?.title ||
                      "Scheduled post"}
                  </strong>
                  <span className={`planner-status ${j.status}`}>
                    {j.status}
                  </span>
                </div>
                <small>
                  {fmt(j.scheduledAt, zone)} · {j.attempts}/{j.maxAttempts}{" "}
                  attempts
                </small>
                {j.lastError && (
                  <small className="planner-job-error">{j.lastError}</small>
                )}
                {j.attemptHistory.map((a) => (
                  <small key={a.id}>
                    Attempt {a.attemptNumber}: {a.result}
                    {a.safeError ? ` (${a.safeError})` : ""}
                  </small>
                ))}
              </div>
              <div className="planner-post-actions">
                {j.status === "queued" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => cancelJob(j.id)}
                  >
                    Cancel
                  </Button>
                )}
                {j.status === "failed" && (
                  <Button size="sm" onClick={() => retryJob(j.id)}>
                    Retry
                  </Button>
                )}
              </div>
            </article>
          ))
        )}
      </Panel>
      <Panel>
        <h2>Drafts & planned content</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : posts.length === 0 ? (
          <p className="muted">No content yet. Create a draft above.</p>
        ) : (
          <div className="planner-post-list">
            {[...posts]
              .sort((a, b) =>
                (a.plannedAt || a.updatedAt).localeCompare(
                  b.plannedAt || b.updatedAt,
                ),
              )
              .map((p) => (
                <article className="planner-post" key={p.id}>
                  <div className="planner-post-main">
                    <div className="planner-post-title">
                      <strong>{p.title || p.body.slice(0, 55)}</strong>
                      <span className={`planner-status ${p.status}`}>
                        {p.status}
                      </span>
                    </div>
                    <p>{p.body}</p>
                    {p.imageUrl && (
                      <a href={p.imageUrl} target="_blank" rel="noreferrer">
                        View linked image
                      </a>
                    )}
                    <small>
                      {p.plannedAt
                        ? fmt(p.plannedAt, p.timezone)
                        : "No planner date"}{" "}
                      ·{" "}
                      {p.targets.length
                        ? p.targets.map(targetName).join(", ")
                        : "No target"}
                    </small>
                  </div>
                  <div className="planner-post-actions">
                    <Button size="sm" variant="outline" onClick={() => edit(p)}>
                      Edit
                    </Button>
                    {p.plannedAt &&
                      p.targets.length > 0 &&
                      !jobs.some(
                        (j) => j.postId === p.id && j.status !== "cancelled",
                      ) && (
                        <Button size="sm" onClick={() => queue(p.id)}>
                          Queue
                        </Button>
                      )}
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => remove(p.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </article>
              ))}
          </div>
        )}
      </Panel>
      <p className="planner-footnote">
        Text content with optional external image URLs. Nexus does not upload or
        store image files. Timezones are saved as IANA identifiers and dates are
        stored as UTC instants.
      </p>
    </div>
  );
}
