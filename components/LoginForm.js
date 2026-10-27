"use client";
import { Handshake } from "lucide-react";

import { useEffect, useState } from "react";
import Link from "next/link";
import posthog from "posthog-js";
import { safeNextPath } from "@/lib/safeRedirect";

// Friendly messages for the ?error=… values the OAuth callback can redirect with.
const ERRORS = {
  google_not_configured: "Google sign-in isn’t configured on this server yet. Use a handle and password below.",
  oauth_state: "Google sign-in couldn’t be verified (the request expired). Please try again.",
  oauth_token: "Google sign-in failed while exchanging the login. Please try again.",
  oauth_email: "Your Google account didn’t share a verified email, so we can’t sign you in that way.",
  oauth_failed: "Google sign-in failed. Please try again.",
};

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8a12 12 0 1 1 7.9-21l5.7-5.7A20 20 0 1 0 24 44c11 0 20-9 20-20 0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8A12 12 0 0 1 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7A20 20 0 0 0 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C39.9 35.9 44 30.5 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  );
}

export default function LoginForm() {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState("");
  const [nextPath, setNextPath] = useState("/");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(safeNextPath(params.get("next")));
    const code = params.get("error");
    if (code) setErr(ERRORS[code] || "Something went wrong. Please try again.");
    const inv = String(params.get("invite") || "").toLowerCase().replace(/^@/, "").trim();
    if (/^[a-z0-9_]{3,20}$/.test(inv)) { setInvite(inv); setMode("signup"); }
  }, []);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "forgot") {
        await fetch("/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
        setForgotSent(true); setBusy(false); return;
      }
      const url = mode === "signup" ? "/api/auth/register" : "/api/auth/login";
      const payload = mode === "signup" ? { handle, name, password, email, invite: invite || undefined } : { handle, password };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setErr(data.error || "Couldn’t sign you in. Check your details and try again.");
        setBusy(false);
        return;
      }
      const eventName = mode === "signup" ? "user_signed_up" : "user_signed_in";
      posthog.identify(data.user.handle, {
        name: data.user.name || data.user.handle,
      });
      posthog.capture(eventName, {
        authentication_method: "handle_password",
      });
      const destination = mode === "signup"
        ? `/onboarding${nextPath !== "/" ? `?next=${encodeURIComponent(nextPath)}` : ""}`
        : nextPath;
      window.location.href = destination;
    } catch {
      setErr("Network error. Please try again.");
      setBusy(false);
    }
  }

  const tab = (key, label) => (
    <button
      type="button"
      onClick={() => { setMode(key); setErr(""); }}
      className="flex-1 rounded-lg py-2 text-sm font-semibold transition-colors"
      style={{
        background: mode === key ? "var(--panel-2)" : "transparent",
        color: mode === key ? "var(--ink)" : "var(--muted)",
        border: mode === key ? "1px solid var(--line-2)" : "1px solid transparent",
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-[420px] px-4 py-10">
      <div className="mb-6 text-center">
        <h1 className="font-display text-2xl font-extrabold">
          Welcome to You<span style={{ color: "var(--brand)" }}>too</span>
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          Watch together. Sign in to keep your friends, parties and playlists.
        </p>
      </div>

      <div className="card p-5">
        {invite && (
          <div className="mb-4 rounded-xl px-3 py-2 text-xs" style={{ background: "var(--panel-2)", border: "1px solid var(--line-2)", color: "var(--brand)" }}>
            <Handshake size={14} className="mr-1 inline-block align-[-2px]" aria-hidden /><b>@{invite}</b> invited you — create an account and you&apos;ll be friends automatically.
          </div>
        )}
        <div className="mb-4 flex gap-1 rounded-xl p-1" style={{ background: "var(--panel)" }}>
          {tab("signin", "Sign in")}
          {tab("signup", "Create account")}
        </div>

        <a
          href={`/api/auth/google?next=${encodeURIComponent(nextPath)}`}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-white py-2.5 text-sm font-semibold text-[#1f1f1f] transition-opacity hover:opacity-90"
        >
          <GoogleMark />
          Continue with Google
        </a>
        <p className="mt-1.5 text-center text-[11px]" style={{ color: "var(--muted)" }}>
          Works with your YouTube account too.
        </p>

        <div className="my-4 flex items-center gap-3 text-[11px]" style={{ color: "var(--muted)" }}>
          <span className="h-px flex-1" style={{ background: "var(--line)" }} />
          or use a handle
          <span className="h-px flex-1" style={{ background: "var(--line)" }} />
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "forgot" ? (
            <>
              <p className="text-xs" style={{ color: "var(--muted)" }}>Enter your account email and we’ll send a reset link.</p>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--muted)" }}>Email</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", color: "var(--ink)" }} />
              </label>
              {forgotSent && <div className="rounded-lg px-3 py-2 text-xs" style={{ background: "color-mix(in srgb, var(--brand) 15%, transparent)", color: "var(--brand)" }}>If an account exists for that email, a reset link is on its way.</div>}
              <button type="submit" disabled={busy} className="btn-brand w-full rounded-xl py-2.5 text-sm font-bold disabled:opacity-60">{busy ? "Sending…" : "Send reset link"}</button>
              <button type="button" onClick={() => { setMode("signin"); setForgotSent(false); setErr(""); }} className="w-full text-center text-[11px]" style={{ color: "var(--brand)" }}>← Back to sign in</button>
            </>
          ) : (
            <>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--muted)" }}>Handle</span>
                <input value={handle} onChange={(e) => setHandle(e.target.value)} autoComplete="username" placeholder="yourhandle" className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", color: "var(--ink)" }} />
              </label>
              {mode === "signup" && (
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--muted)" }}>Display name</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="What friends see" className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", color: "var(--ink)" }} />
                </label>
              )}
              {mode === "signup" && (
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--muted)" }}>Email <span style={{ color: "var(--muted-2)" }}>(optional — for verification &amp; recovery)</span></span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", color: "var(--ink)" }} />
                </label>
              )}
              <label className="block">
                <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--muted)" }}>Password</span>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"} className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", color: "var(--ink)" }} />
              </label>
              {mode === "signin" && <button type="button" onClick={() => { setMode("forgot"); setErr(""); }} className="text-[11px]" style={{ color: "var(--brand)" }}>Forgot password?</button>}
              {err && (<div className="rounded-lg px-3 py-2 text-xs" style={{ background: "color-mix(in srgb, var(--coral) 15%, transparent)", color: "var(--coral)", border: "1px solid color-mix(in srgb, var(--coral) 35%, transparent)" }}>{err}</div>)}
              <button type="submit" disabled={busy} className="btn-brand w-full rounded-xl py-2.5 text-sm font-bold disabled:opacity-60">{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
            </>
          )}
        </form>
      </div>

      <p className="mt-4 text-center text-[11px]" style={{ color: "var(--muted)" }}>
        Your password is stored only as a salted scrypt hash — never in plain text.{" "}
        <Link href="/feedback" style={{ color: "var(--brand)" }}>Report a problem</Link>
      </p>
    </div>
  );
}
