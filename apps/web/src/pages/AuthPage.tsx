import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HandleSSOCallback, useSignIn, useSignUp } from "@clerk/react";
import {
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Separator } from "../components/ui/separator";

type AuthMode = "login" | "register" | "reset-password";

function getClerkError(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "errors" in error &&
    Array.isArray(error.errors)
  ) {
    const first = error.errors[0] as
      { longMessage?: string; message?: string } | undefined;
    if (first?.longMessage || first?.message) {
      return first.longMessage ?? first.message!;
    }
  }
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-4">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.47-4.74 7.16l7.64 5.92c4.46-4.11 7.14-10.17 7.14-17.55Z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59a14.45 14.45 0 0 1 0-9.18l-7.98-6.19a23.97 23.97 0 0 0 0 21.56l7.98-6.19Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.9-5.9l-7.64-5.92c-2.12 1.44-4.84 2.29-8.26 2.29-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
      />
    </svg>
  );
}

function AuthBrand() {
  return (
    <Link
      to="/"
      className="inline-flex w-fit items-center gap-3 text-foreground no-underline"
    >
      <span className="grid size-10 place-items-center rounded-xl border border-white/20 bg-white/10 text-lg font-semibold text-white shadow-lg shadow-black/20">
        N
      </span>
      <span className="text-xl font-semibold tracking-tight text-white">
        Nexus
      </span>
    </Link>
  );
}

function GoogleOAuthButton() {
  const { signIn, fetchStatus } = useSignIn();
  const [error, setError] = useState("");

  async function handleGoogleSignIn() {
    setError("");
    try {
      const { error: ssoError } = await signIn.sso({
        strategy: "oauth_google",
        redirectCallbackUrl: "/sso-callback",
        redirectUrl: "/",
      });
      if (ssoError) setError(getClerkError(ssoError));
    } catch (cause) {
      setError(getClerkError(cause));
    }
  }

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full justify-center gap-3 border-input bg-background/70 text-foreground hover:bg-accent"
        onClick={() => void handleGoogleSignIn()}
        disabled={fetchStatus === "fetching"}
      >
        {fetchStatus === "fetching" ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <GoogleMark />
        )}
        Continue with Google
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function AuthDivider({ label = "Or continue with email" }: { label?: string }) {
  return (
    <div className="relative flex items-center justify-center py-1">
      <Separator className="absolute inset-x-0 top-1/2 -translate-y-1/2" />
      <span className="relative bg-card px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

function SignInForm() {
  const { signIn, fetchStatus } = useSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationRequired, setVerificationRequired] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  async function finalizeSignIn() {
    try {
      const { error: finalizeError } = await signIn.finalize({
        navigate: async ({ session, decorateUrl }) => {
          const from =
            (location.state as { from?: string } | null)?.from ?? "/";
          const destination = session?.currentTask
            ? `/session-tasks/${session.currentTask.key}`
            : from;
          const url = decorateUrl(destination);
          if (url.startsWith("http")) window.location.href = url;
          else navigate(url, { replace: true });
        },
      });
      if (finalizeError) setError(getClerkError(finalizeError));
    } catch (cause) {
      setError(getClerkError(cause));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      const { error: passwordError } = await signIn.password({
        emailAddress: email.trim(),
        password,
      });
      if (passwordError) {
        setError(getClerkError(passwordError));
        return;
      }

      if (signIn.status === "complete") {
        await finalizeSignIn();
        return;
      }

      if (
        signIn.status === "needs_client_trust" ||
        signIn.status === "needs_second_factor"
      ) {
        const emailFactor = signIn.supportedSecondFactors.find(
          (factor) => factor.strategy === "email_code",
        );
        if (emailFactor) {
          const { error: sendError } = await signIn.mfa.sendEmailCode();
          if (sendError) {
            setError(getClerkError(sendError));
            return;
          }
          setVerificationEmail(email.trim());
          setVerificationRequired(true);
          return;
        }

        setError(
          "This account requires a verification method that is not available on this page. Try Google sign-in or contact your workspace administrator.",
        );
        return;
      }

      setError(
        "Clerk could not complete this sign-in (status: " +
          signIn.status +
          "). Please try again.",
      );
    } catch (cause) {
      setError(getClerkError(cause));
    }
  }

  async function resendVerificationCode() {
    setError("");
    try {
      const { error: sendError } = await signIn.mfa.sendEmailCode();
      if (sendError) setError(getClerkError(sendError));
    } catch (cause) {
      setError(getClerkError(cause));
    }
  }

  async function handleVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      const { error: verifyError } = await signIn.mfa.verifyEmailCode({
        code: verificationCode.trim(),
      });
      if (verifyError) {
        setError(getClerkError(verifyError));
        return;
      }

      if (signIn.status === "complete") {
        await finalizeSignIn();
      } else {
        setError(
          "The verification code was accepted, but sign-in is still incomplete (status: " +
            signIn.status +
            ").",
        );
      }
    } catch (cause) {
      setError(getClerkError(cause));
    }
  }

  if (verificationRequired) {
    return (
      <form
        className="grid gap-4"
        onSubmit={(event) => void handleVerification(event)}
      >
        <div className="grid gap-2">
          <Label htmlFor="sign-in-verification-code">Verification code</Label>
          <Input
            id="sign-in-verification-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Enter the 6-digit code"
            value={verificationCode}
            onChange={(event) =>
              setVerificationCode(
                event.target.value.replace(/\D/g, "").slice(0, 6),
              )
            }
            required
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Clerk sent a one-time verification code to{" "}
            <span className="font-medium text-foreground">
              {verificationEmail}
            </span>
            . Enter that code to trust this device and finish signing in.
          </p>
        </div>
        {error && (
          <p role="alert" className="text-sm leading-relaxed text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          className="h-11 w-full"
          disabled={fetchStatus === "fetching" || verificationCode.length !== 6}
        >
          {fetchStatus === "fetching" ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : null}
          Verify and sign in
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="link"
            className="h-auto px-0 text-xs"
            onClick={() => void resendVerificationCode()}
            disabled={fetchStatus === "fetching"}
          >
            Resend verification code
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-auto px-2 text-xs"
            onClick={() => {
              setVerificationRequired(false);
              setVerificationCode("");
              setVerificationEmail("");
              setPassword("");
              setError("");
            }}
            disabled={fetchStatus === "fetching"}
          >
            Use another sign-in method
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid gap-2">
        <Label htmlFor="sign-in-email">Email address</Label>
        <Input
          id="sign-in-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="sign-in-password">Password</Label>
          <Link
            to="/reset-password"
            className="text-xs text-primary underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Input
          id="sign-in-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-sm leading-relaxed text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        className="mt-1 h-11 w-full"
        disabled={fetchStatus === "fetching"}
      >
        {fetchStatus === "fetching" ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : null}
        Sign in
        {fetchStatus !== "fetching" ? <ArrowRight className="size-4" /> : null}
      </Button>
    </form>
  );
}

function SignUpForm() {
  const { signUp, fetchStatus } = useSignUp();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationRequired, setVerificationRequired] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const { error: signUpError } = await signUp.password({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      emailAddress: email.trim(),
      password,
    });
    if (signUpError) {
      setError(getClerkError(signUpError));
      return;
    }

    const { error: sendCodeError } = await signUp.verifications.sendEmailCode();
    if (sendCodeError) {
      setError(getClerkError(sendCodeError));
      return;
    }
    setVerificationRequired(true);
  }

  async function handleVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const { error: verifyError } = await signUp.verifications.verifyEmailCode({
      code: verificationCode.trim(),
    });
    if (verifyError) {
      setError(getClerkError(verifyError));
      return;
    }

    if (signUp.status === "complete") {
      const { error: finalizeError } = await signUp.finalize({
        navigate: async ({ session, decorateUrl }) => {
          const destination = session?.currentTask
            ? `/session-tasks/${session.currentTask.key}`
            : "/";
          const url = decorateUrl(destination);
          if (url.startsWith("http")) window.location.href = url;
          else navigate(url, { replace: true });
        },
      });
      if (finalizeError) setError(getClerkError(finalizeError));
    } else {
      setError(
        "Your account still needs additional information. Check the required fields in your Clerk sign-up settings.",
      );
    }
  }

  if (verificationRequired) {
    return (
      <form
        className="grid gap-4"
        onSubmit={(event) => void handleVerification(event)}
      >
        <div className="grid gap-2">
          <Label htmlFor="verification-code">Verification code</Label>
          <Input
            id="verification-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Enter the 6-digit code"
            value={verificationCode}
            onChange={(event) =>
              setVerificationCode(
                event.target.value.replace(/\D/g, "").slice(0, 6),
              )
            }
            required
          />
          <p className="text-xs text-muted-foreground">
            We sent a verification code to{" "}
            <span className="font-medium text-foreground">{email}</span>.
          </p>
        </div>
        {error && (
          <p role="alert" className="text-sm leading-relaxed text-destructive">
            {error}
          </p>
        )}
        <div id="clerk-captcha" />
        <Button
          type="submit"
          className="h-11 w-full"
          disabled={fetchStatus === "fetching" || verificationCode.length !== 6}
        >
          {fetchStatus === "fetching" ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : null}
          Verify and create account
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={() => {
            setVerificationRequired(false);
            setVerificationCode("");
            setError("");
          }}
          disabled={fetchStatus === "fetching"}
        >
          Change account details
        </Button>
      </form>
    );
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="sign-up-first-name">First name</Label>
          <Input
            id="sign-up-first-name"
            name="firstName"
            autoComplete="given-name"
            placeholder="First name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="sign-up-last-name">Last name</Label>
          <Input
            id="sign-up-last-name"
            name="lastName"
            autoComplete="family-name"
            placeholder="Last name"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            required
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="sign-up-email">Email address</Label>
        <Input
          id="sign-up-email"
          name="emailAddress"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="sign-up-password">Password</Label>
          <Input
            id="sign-up-password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="sign-up-confirm-password">Confirm password</Label>
          <Input
            id="sign-up-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={8}
            required
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm leading-relaxed text-destructive">
          {error}
        </p>
      )}
      <div id="clerk-captcha" />
      <Button
        type="submit"
        className="mt-1 h-11 w-full"
        disabled={fetchStatus === "fetching"}
      >
        {fetchStatus === "fetching" ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : null}
        Continue
        {fetchStatus !== "fetching" ? <ArrowRight className="size-4" /> : null}
      </Button>
    </form>
  );
}

function ResetPasswordForm() {
  const { signIn, fetchStatus } = useSignIn();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState<"email" | "code" | "password">("email");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const { error: createError } = await signIn.create({
      identifier: email.trim(),
    });
    if (createError) {
      setError(getClerkError(createError));
      return;
    }
    const { error: sendCodeError } =
      await signIn.resetPasswordEmailCode.sendCode();
    if (sendCodeError) {
      setError(getClerkError(sendCodeError));
      return;
    }
    setStep("code");
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const { error: verifyError } =
      await signIn.resetPasswordEmailCode.verifyCode({
        code: code.trim(),
      });
    if (verifyError) {
      setError(getClerkError(verifyError));
      return;
    }
    setStep("password");
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    const { error: resetError } =
      await signIn.resetPasswordEmailCode.submitPassword({
        password,
        signOutOfOtherSessions: true,
      });
    if (resetError) {
      setError(getClerkError(resetError));
      return;
    }

    if (signIn.status === "complete") {
      const { error: finalizeError } = await signIn.finalize({
        navigate: async ({ session, decorateUrl }) => {
          const destination = session?.currentTask
            ? `/session-tasks/${session.currentTask.key}`
            : "/";
          const url = decorateUrl(destination);
          if (url.startsWith("http")) window.location.href = url;
          else navigate(url, { replace: true });
        },
      });
      if (finalizeError) setError(getClerkError(finalizeError));
    } else {
      setError("Password reset is not complete. Please try again.");
    }
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) =>
        void (step === "email"
          ? requestCode(event)
          : step === "code"
            ? verifyCode(event)
            : resetPassword(event))
      }
    >
      {step === "email" ? (
        <div className="grid gap-2">
          <Label htmlFor="reset-email">Email address</Label>
          <Input
            id="reset-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
      ) : null}
      {step === "code" ? (
        <div className="grid gap-2">
          <Label htmlFor="reset-code">Verification code</Label>
          <Input
            id="reset-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Enter the 6-digit code"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            required
          />
          <p className="text-xs text-muted-foreground">
            Enter the code sent to {email}.
          </p>
        </div>
      ) : null}
      {step === "password" ? (
        <>
          <div className="grid gap-2">
            <Label htmlFor="reset-password">New password</Label>
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="reset-confirm-password">Confirm new password</Label>
            <Input
              id="reset-confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>
        </>
      ) : null}
      {error && (
        <p role="alert" className="text-sm leading-relaxed text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        className="h-11 w-full"
        disabled={
          fetchStatus === "fetching" || (step === "code" && code.length !== 6)
        }
      >
        {fetchStatus === "fetching" ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : null}
        {step === "email"
          ? "Send verification code"
          : step === "code"
            ? "Verify code"
            : "Reset password"}
      </Button>
      {step !== "email" ? (
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={() => setStep(step === "password" ? "code" : "email")}
          disabled={fetchStatus === "fetching"}
        >
          Go back
        </Button>
      ) : null}
    </form>
  );
}

function AuthVisual() {
  return (
    <aside className="auth-visual relative hidden min-h-screen overflow-hidden border-r border-white/10 lg:block">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[url('/auth-background.gif')] bg-cover bg-center"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-slate-950/80" />
      <div className="relative flex min-h-screen flex-col justify-between p-12 xl:p-16">
        <AuthBrand />
        <div className="max-w-xl pb-8">
          <p className="mb-5 text-sm font-medium text-slate-300">
            Nexus workspace
          </p>
          <h2 className="text-4xl font-semibold leading-[1.12] tracking-tight text-white xl:text-5xl">
            Plan content.
            <br />
            <span className="text-slate-200">Work as a team.</span>
          </h2>
          <p className="mt-6 max-w-md text-base leading-7 text-white/75">
            Keep post drafts, planning dates and team conversations in one
            workspace. Social metrics are marked as demo data.
          </p>
          <div className="mt-10 grid gap-4 border-t border-white/15 pt-7 text-sm text-white/80">
            {[
              "Drafts remain editable before publishing",
              "Direct and group messages are stored in Nexus",
              "Sample social metrics are clearly labelled",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle2 className="size-4 shrink-0 text-slate-300" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs tracking-wide text-white/55">
          Content planning · Team messaging · Demo analytics
        </p>
      </div>
    </aside>
  );
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isReset = mode === "reset-password";
  const title = isLogin
    ? "Sign in"
    : isRegister
      ? "Create your account"
      : "Reset your password";
  const description = isLogin
    ? "Sign in to manage drafts, conversations and your workspace."
    : isRegister
      ? "Create an account to start using the Nexus workspace."
      : "Verify your email address, then choose a new password.";

  return (
    <div
      className={
        "min-h-screen bg-background text-foreground " +
        (isReset ? "auth-reset-layout" : "lg:grid lg:grid-cols-2")
      }
    >
      {!isReset ? <AuthVisual /> : null}
      <main
        className={
          "flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-10 " +
          (isReset ? "auth-reset-main" : "")
        }
      >
        <div className="w-full max-w-[460px] space-y-6">
          <div
            className={"flex justify-center " + (isReset ? "" : "lg:hidden")}
          >
            <AuthBrand />
          </div>
          <Card className="border-border/80 bg-card/95 shadow-2xl shadow-black/35 backdrop-blur">
            <CardHeader className="space-y-1 pb-5">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                  Nexus identity
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-emerald-400" />
                  Clerk secured
                </span>
              </div>
              <CardTitle as="h1" className="text-2xl">
                {title}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              {!isReset && (
                <>
                  <GoogleOAuthButton />
                  <AuthDivider />
                </>
              )}
              {isLogin ? <SignInForm /> : null}
              {isRegister ? <SignUpForm /> : null}
              {isReset ? <ResetPasswordForm /> : null}
            </CardContent>
            <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-5 text-sm">
              {isLogin ? (
                <div className="text-muted-foreground">
                  <span className="mr-1">Don't have an account?</span>
                  <Link
                    to="/register"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Sign up
                  </Link>
                </div>
              ) : isRegister ? (
                <div className="text-muted-foreground">
                  <span className="mr-1">Already have an account?</span>
                  <Link
                    to="/login"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Sign in
                  </Link>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Back to sign in
                </Link>
              )}
              {isLogin ? (
                <Link
                  to="/reset-password"
                  className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Reset password
                </Link>
              ) : null}
            </CardFooter>
          </Card>
          <p className="text-center text-xs text-muted-foreground">
            Your account is protected by Clerk authentication and verified by
            the Nexus API.
          </p>
        </div>
      </main>
    </div>
  );
}

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setTimedOut(true), 20_000);
    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <main className="sso-callback-page flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="sso-callback-card flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-card px-7 py-8 text-center shadow-lg">
        {!timedOut ? (
          <>
            <HandleSSOCallback
              navigateToApp={({ session, decorateUrl }) => {
                const destination = session?.currentTask
                  ? "/session-tasks/" + session.currentTask.key
                  : "/";
                const url = decorateUrl(destination);
                if (url.startsWith("http")) {
                  window.location.href = url;
                } else {
                  navigate(url, { replace: true });
                }
              }}
              navigateToSignIn={() => navigate("/login", { replace: true })}
              navigateToSignUp={() => navigate("/register", { replace: true })}
            />
            <LoaderCircle className="size-5 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Completing secure sign-in…
            </p>
            <div id="clerk-captcha" />
          </>
        ) : (
          <>
            <p className="eyebrow">Sign-in interrupted</p>
            <h1 className="text-xl font-semibold">
              We couldn’t finish signing you in.
            </h1>
            <p
              role="alert"
              className="text-sm leading-relaxed text-muted-foreground"
            >
              The identity provider did not complete the callback in time. Your
              account has not been changed. Return to sign in and try again.
            </p>
            <Button asChild className="w-full">
              <Link to="/login">Return to sign in</Link>
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
