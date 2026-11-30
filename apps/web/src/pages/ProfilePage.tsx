import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../api/client";
import {
  Alert,
  Badge,
  Button,
  PageHeader,
  Panel,
  TextField,
} from "../components/ui";

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await updateProfile(displayName.trim());
      setNotice("Your profile has been updated.");
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "The profile could not be updated.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="YOUR ACCOUNT"
        title="Profile settings"
        description="Manage the personal details attached to your Nexus identity."
      />
      <div className="profile-grid">
        <Panel className="identity-panel">
          <div className="profile-avatar">
            {user?.displayName.slice(0, 1).toUpperCase()}
          </div>
          <h2>{user?.displayName}</h2>
          <p className="muted">{user?.email}</p>
          <Badge tone="accent">{user?.role || "user"}</Badge>
          <div className="identity-divider" />
          <div className="identity-fact">
            <span>Account ID</span>
            <code>{user?.id}</code>
          </div>
          <div className="identity-fact">
            <span>Access</span>
            <strong>Personal workspace</strong>
          </div>
        </Panel>
        <Panel>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">PERSONAL DETAILS</p>
              <h2>Edit profile</h2>
            </div>
            <Badge>Account</Badge>
          </div>
          <form className="profile-form" onSubmit={handleSubmit}>
            <TextField
              label="Display name"
              name="displayName"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              minLength={2}
              maxLength={80}
              autoComplete="name"
              required
            />
            <TextField
              label="Email address"
              name="email"
              type="email"
              value={user?.email || ""}
              disabled
              readOnly
            />
            <div className="form-footnote">
              Email address and role are protected account fields and cannot be
              changed here.
            </div>
            {error && <Alert>{error}</Alert>}
            {notice && <Alert tone="success">{notice}</Alert>}
            <div className="form-actions">
              <Button
                type="submit"
                variant="primary"
                disabled={saving || displayName.trim() === user?.displayName}
              >
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}
