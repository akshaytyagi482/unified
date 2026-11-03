"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function Inner() {
  const token = useSearchParams().get("token");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  async function submit() {
    setMsg("");
    if (pw.length < 8) { setMsg("Use a password of at least 8 characters."); return; }
    const d = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: pw }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) { setDone(true); setTimeout(() => (window.location.href = "/"), 1200); } else setMsg(d.error || "Could not reset.");
  }
  if (!token) return <div className="mx-auto max-w-md py-16 text-center"><p className="text-sm" style={{ color: "var(--coral)" }}>Missing reset token.</p></div>;
  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="font-display text-2xl font-extrabold">Choose a new password</h1>
      {done ? (
        <p className="mt-3 text-sm" style={{ color: "var(--brand)" }}>Password updated — signing you in…</p>
      ) : (
        <>
          <label className="field-label mt-4">New password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" className="field" /></label>
          {msg && <div className="mt-2 text-xs" style={{ color: "var(--coral)" }}>{msg}</div>}
          <button onClick={submit} className="btn-brand mt-3 rounded-lg px-5 py-2 text-sm">Update password</button>
        </>
      )}
      <Link href="/login" className="mt-5 block text-sm" style={{ color: "var(--brand)" }}>← Back to sign in</Link>
    </div>
  );
}
export default function ResetPage() { return <Suspense><Inner /></Suspense>; }
