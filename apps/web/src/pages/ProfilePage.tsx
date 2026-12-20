import { useState, type FormEvent } from "react";
import {
  AtSign,
  BadgeCheck,
  Check,
  Copy,
  Fingerprint,
  LockKeyhole,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../api/client";
import { Alert, Badge, Button, PageHeader } from "../components/ui";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  async function copyAccountId() {
    if (!user?.id) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(user.id);
      } else {
        throw new Error("Clipboard API unavailable");
      }
      setCopyStatus("copied");
      window.setTimeout(() => setCopyStatus("idle"), 1800);
    } catch {
      // Clipboard access can be denied in embedded or restricted browsers.
      // Fall back to the browser's selection-based copy command.
      try {
        const field = document.createElement("textarea");
        field.value = user.id;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Copy command was rejected");
        setCopyStatus("copied");
        window.setTimeout(() => setCopyStatus("idle"), 1800);
      } catch {
        setCopyStatus("failed");
      }
    }
  }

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

  const initials = (user?.displayName || "N")
    .split(/\\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="profile-page">
      <PageHeader
        eyebrow="Account and security"
        title="Profile settings"
        description="Manage the personal details attached to your Nexus identity."
      />

      <div className="profile-grid">
        <Card className="profile-identity-card">
          <CardContent>
            <div className="profile-cover-art">
              <span className="profile-cover-label">Personal workspace</span>
            </div>
            <Avatar className="profile-avatar">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="profile-identity-main">
              <Badge tone="success">
                <BadgeCheck /> Active identity
              </Badge>
              <h2>{user?.displayName}</h2>
              <p>{user?.email}</p>
              <span className="profile-role">{user?.role || "user"}</span>
            </div>
            <div className="profile-identity-details">
              <div>
                <span>Account ID</span>
                <div className="profile-id-row">
                  <code>{user?.id}</code>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="profile-copy-id"
                    aria-label="Copy account ID"
                    onClick={() => void copyAccountId()}
                  >
                    {copyStatus === "copied" ? <Check /> : <Copy />}
                    {copyStatus === "copied"
                      ? "Copied"
                      : copyStatus === "failed"
                        ? "Copy failed"
                        : "Copy"}
                  </Button>
                </div>
              </div>
              <div>
                <span>Workspace</span>
                <strong>Personal workspace</strong>
              </div>
              <div>
                <span>Authentication</span>
                <strong>Clerk secured</strong>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="profile-settings-stack">
          <Card className="profile-settings-card">
            <CardHeader>
              <div className="profile-section-icon">
                <UserRound />
              </div>
              <p className="eyebrow">Personal details</p>
              <CardTitle as="h2">Your profile</CardTitle>
              <CardDescription>
                Keep the name shown across your Nexus workspace up to date.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="profile-form" onSubmit={handleSubmit}>
                <div className="profile-form-field">
                  <Label htmlFor="displayName">Display name</Label>
                  <Input
                    id="displayName"
                    name="displayName"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    required
                  />
                </div>
                <div className="profile-form-field">
                  <Label htmlFor="profile-email">Email address</Label>
                  <div className="profile-input-with-icon">
                    <AtSign />
                    <Input
                      id="profile-email"
                      name="email"
                      type="email"
                      value={user?.email || ""}
                      disabled
                      readOnly
                    />
                    <Badge variant="outline">Verified</Badge>
                  </div>
                </div>
                <p className="profile-field-note">
                  Email and role are protected account fields and cannot be
                  changed here.
                </p>
                {error && <Alert>{error}</Alert>}
                {notice && <Alert tone="success">{notice}</Alert>}
                <div className="profile-form-actions">
                  <Button
                    type="submit"
                    disabled={
                      saving || displayName.trim() === user?.displayName
                    }
                  >
                    <Save />
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="profile-security-card">
            <CardHeader>
              <div className="profile-section-icon security">
                <ShieldCheck />
              </div>
              <p className="eyebrow">Security</p>
              <CardTitle as="h2">Your account is protected</CardTitle>
              <CardDescription>
                Nexus uses Clerk for authentication and verifies your session
                before loading workspace data.
              </CardDescription>
            </CardHeader>
            <CardContent className="profile-security-list">
              <div>
                <span className="profile-security-icon">
                  <LockKeyhole />
                </span>
                <div>
                  <strong>Secure session</strong>
                  <small>Session tokens are managed by Clerk.</small>
                </div>
                <Badge tone="success">Active</Badge>
              </div>
              <div>
                <span className="profile-security-icon">
                  <Fingerprint />
                </span>
                <div>
                  <strong>Identity verification</strong>
                  <small>Protected by your configured sign-in methods.</small>
                </div>
                <Badge tone="success">Enabled</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
