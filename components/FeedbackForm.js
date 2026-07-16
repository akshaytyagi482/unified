"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import posthog from "posthog-js";

const KINDS = [
  { key: "improvement", label: "Improvement" },
  { key: "idea", label: "Idea" },
  { key: "bug", label: "Bug" },
  { key: "other", label: "Other" },
];

const MAX = 4000;

export default function FeedbackForm() {
  const [kind, setKind] = useState("improvement");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent | error
  const [err, setErr] = useState("");
  const [path, setPath] = useState("");

  // The page the visitor came from — helps the owner see where feedback is about.
  useEffect(() => { setPath(document.referrer || ""); }, []);

  async function submit(e) {
    e.preventDefault();
    if (message.trim().length < 3) { setErr("Please write a little more so we can act on it."); return; }
    setErr("");
    setState("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ kind, message, email, path }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setErr(data.error || "Couldn’t send that. Please try again in a moment.");
        setState("error");
        return;
      }
      setState("sent");
      if (kind === "bug") posthog.capture("bug_reported", { feedbackKind: kind });
      else if (kind === "idea" || kind === "improvement") posthog.capture("feature_requested", { feedbackKind: kind });
    } catch {
      setErr("Network error. Please try again.");
      setState("error");
    }
  }

  function reset() {
    setMessage(""); setEmail(""); setKind("improvement"); setErr(""); setState("idle");
  }

  if (state === "sent") {
    return (
      <div className="mx-auto w-full max-w-[560px] px-4 py-12 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full"
          style={{ background: "color-mix(in srgb, var(--brand) 18%, transparent)", color: "var(--brand)" }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold">Thank you</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm" style={{ color: "var(--muted)" }}>
          Your note has been sent to the team. It genuinely helps shape what we build next.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <button onClick={reset} className="rounded-xl px-5 py-2.5 text-sm font-semibold"
            style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>
            Send another
          </button>
          <Link href="/" className="btn-brand rounded-xl px-5 py-2.5 text-sm">Back to YouToo</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[560px] px-4 py-10">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-extrabold">Send feedback</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          Found a bug or have an idea to make YouToo better? Tell us — it goes straight to the team.
        </p>
      </div>

      <form onSubmit={submit} className="card space-y-4 p-5">
        <div>
          <span className="mb-1.5 block text-xs font-semibold" style={{ color: "var(--muted)" }}>What kind of feedback?</span>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button
                key={k.key}
                type="button"
                onClick={() => setKind(k.key)}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  background: kind === k.key ? "var(--brand)" : "var(--panel)",
                  color: kind === k.key ? "var(--brand-ink)" : "var(--muted)",
                  border: "1px solid var(--line-2)",
                }}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--muted)" }}>Your message</span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MAX))}
            rows={6}
            placeholder="Describe the bug, or the improvement you'd love to see…"
            className="w-full resize-y rounded-lg px-3 py-2 text-sm outline-none"
            style={{ background: "var(--panel)", border: "1px solid var(--line-2)", color: "var(--ink)" }}
          />
          <span className="mt-1 block text-right text-[11px]" style={{ color: "var(--muted)" }}>{message.length}/{MAX}</span>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold" style={{ color: "var(--muted)" }}>
            Your email <span style={{ opacity: 0.7 }}>(optional — so we can reply)</span>
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg px-3 py-2 text-sm outline-none"
            style={{ background: "var(--panel)", border: "1px solid var(--line-2)", color: "var(--ink)" }}
          />
        </label>

        {err && (
          <div
            className="rounded-lg px-3 py-2 text-xs"
            style={{ background: "color-mix(in srgb, var(--coral) 15%, transparent)", color: "var(--coral)", border: "1px solid color-mix(in srgb, var(--coral) 35%, transparent)" }}
          >
            {err}
          </div>
        )}

        <button type="submit" disabled={state === "sending"} className="btn-brand w-full rounded-xl py-2.5 text-sm font-bold disabled:opacity-60">
          {state === "sending" ? "Sending…" : "Send feedback"}
        </button>
      </form>
    </div>
  );
}
