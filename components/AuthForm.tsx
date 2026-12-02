"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";
import {
  getConfiguredOAuthProviders,
  sanitizeNextPath,
  type OAuthProviderId,
} from "@/lib/authRedirect";
import { syncPendingArticleClaims } from "@/lib/pendingClaim";
import { LoadingButton } from "@/components/LoadingButton";

type Mode = "login" | "signup";
type AuthMethod = "password" | "magic";

const PROVIDER_META: Record<
  OAuthProviderId,
  { label: string; icon: React.ReactNode }
> = {
  google: {
    label: "Continue with Google",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
        />
      </svg>
    ),
  },
  apple: {
    label: "Continue with Apple",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
      </svg>
    ),
  },
  twitter: {
    label: "Continue with X",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
};

function validateEmail(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter a valid email address.";
  }
  return "";
}

function validatePassword(value: string, mode: Mode): string {
  if (!value) return "Enter your password.";
  if (mode === "signup" && value.length < 6) {
    return "Use at least 6 characters.";
  }
  return "";
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/account");
  const callbackError =
    searchParams.get("error") === "auth_callback_failed"
      ? "Sign-in link expired or could not be verified. Please try again."
      : "";

  const [method, setMethod] = useState<AuthMethod>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<OAuthProviderId | null>(null);
  const [error, setError] = useState(callbackError);
  const [message, setMessage] = useState("");
  const [awaitingEmailConfirmation, setAwaitingEmailConfirmation] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const oauthProviders = getConfiguredOAuthProviders();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  const emailError = emailTouched ? validateEmail(email) : "";
  const passwordError =
    method === "password" && passwordTouched
      ? validatePassword(password, mode)
      : "";

  const title = mode === "login" ? "Welcome back" : "Create your account";
  const subtitle =
    mode === "login"
      ? "Sign in to edit, publish, and manage your WikiMe entries."
      : "Save your Wikipedia-style articles and claim permanent links.";

  const startOAuth = async (provider: OAuthProviderId) => {
    setError("");
    setMessage("");
    if (!isSupabaseBrowserConfigured()) {
      setError("Supabase is not configured. Add keys to .env.local.");
      return;
    }
    setOauthBusy(provider);
    try {
      const supabase = createClient();
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (oauthErr) throw oauthErr;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start sign in");
      setOauthBusy(null);
    }
  };

  const resendConfirmation = async () => {
    if (resendCooldown > 0 || !email.trim()) return;
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (resendErr) throw resendErr;
      setResendCooldown(30);
      setMessage(`Confirmation link resent to ${email.trim()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend confirmation");
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setAwaitingEmailConfirmation(false);
    setEmailTouched(true);
    if (method === "password") setPasswordTouched(true);

    const eErr = validateEmail(email);
    const pErr = method === "password" ? validatePassword(password, mode) : "";
    if (eErr || pErr) return;

    if (!isSupabaseBrowserConfigured()) {
      setError("Supabase is not configured. Add keys to .env.local.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const cleanEmail = email.trim();

      if (method === "magic") {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (otpError) throw otpError;
        setMessage(`Check ${cleanEmail} for your instant sign-in link.`);
        return;
      }

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          await syncPendingArticleClaims();
          router.push(nextPath);
          router.refresh();
          return;
        }

        setAwaitingEmailConfirmation(true);
        setResendCooldown(30);
        setMessage(
          `We sent a confirmation link to ${cleanEmail}. Confirm your email to continue.`,
        );
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (signInError) throw signInError;
      await syncPendingArticleClaims();
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const nextQuery =
    nextPath && nextPath !== "/account"
      ? `?next=${encodeURIComponent(nextPath)}`
      : "";

  return (
    <div className="auth-card">
      <h1 className="auth-card-title">{title}</h1>
      <p className="auth-card-subtitle">{subtitle}</p>

      {oauthProviders.length > 0 && (
        <>
          <div className="auth-oauth-stack">
            {oauthProviders.map((provider) => {
              const meta = PROVIDER_META[provider];
              return (
                <button
                  key={provider}
                  type="button"
                  className="auth-oauth-btn"
                  disabled={busy || oauthBusy !== null}
                  onClick={() => void startOAuth(provider)}
                >
                  {meta.icon}
                  <span>
                    {oauthBusy === provider ? "Redirecting…" : meta.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="auth-divider" role="separator">
            <span>or</span>
          </div>
        </>
      )}

      <div className="auth-method-tabs" role="tablist" aria-label="Sign in method">
        <button
          type="button"
          role="tab"
          aria-selected={method === "password"}
          className={`auth-method-tab${method === "password" ? " auth-method-tab--active" : ""}`}
          onClick={() => {
            setMethod("password");
            setError("");
            setMessage("");
          }}
        >
          Password
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={method === "magic"}
          className={`auth-method-tab${method === "magic" ? " auth-method-tab--active" : ""}`}
          onClick={() => {
            setMethod("magic");
            setError("");
            setMessage("");
          }}
        >
          Magic link
        </button>
      </div>

      <form onSubmit={submit} className="auth-form" noValidate>
        <label className="auth-label">
          <span>Email</span>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint={method === "magic" ? "send" : "next"}
            placeholder="you@domain.com"
            required
            aria-invalid={Boolean(emailError)}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
            onBlur={() => setEmailTouched(true)}
            className="auth-input"
          />
          <span className="auth-field-hint" aria-live="polite">
            {emailError}
          </span>
        </label>

        {method === "password" && (
          <label className="auth-label">
            <span>Password</span>
            <div className="auth-input-wrap">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                enterKeyHint="go"
                placeholder={mode === "signup" ? "At least 6 characters" : "••••••••"}
                required
                minLength={6}
                aria-invalid={Boolean(passwordError)}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                onBlur={() => setPasswordTouched(true)}
                className="auth-input auth-input--with-toggle"
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <span className="auth-field-hint" aria-live="polite">
              {passwordError}
            </span>
          </label>
        )}

        <div className="auth-feedback-slot" aria-live="polite">
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <div className="auth-message-box">
              <p className="auth-message">{message}</p>
              {awaitingEmailConfirmation && (
                <button
                  type="button"
                  className="auth-resend-btn"
                  disabled={busy || resendCooldown > 0}
                  onClick={() => void resendConfirmation()}
                >
                  {resendCooldown > 0
                    ? `Resend email in ${resendCooldown}s`
                    : "Resend confirmation email"}
                </button>
              )}
            </div>
          )}
        </div>

        <LoadingButton
          type="submit"
          className="btn-primary auth-submit"
          loading={busy}
          disabled={oauthBusy !== null}
          loadingLabel={
            method === "magic"
              ? "Sending link…"
              : mode === "login"
                ? "Signing in…"
                : "Creating account…"
          }
        >
          {method === "magic"
            ? "Send magic link"
            : mode === "login"
              ? "Sign in"
              : "Create account"}
        </LoadingButton>
      </form>

      <p className="auth-switch">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href={`/signup${nextQuery}`} className="auth-link">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href={`/login${nextQuery}`} className="auth-link">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
