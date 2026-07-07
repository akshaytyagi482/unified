"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function Inner() {
  const token = useSearchParams().get("token");
  const [state, setState] = useState("verifying");
  useEffect(() => {
    if (!token) { setState("bad"); return; }
    fetch("/api/auth/verify?token=" + encodeURIComponent(token)).then((r) => r.json()).then((d) => setState(d.ok ? "ok" : "bad")).catch(() => setState("bad"));
  }, [token]);
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-display text-2xl font-extrabold">Email verification</h1>
      {state === "verifying" && <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>Verifying…</p>}
      {state === "ok" && <p className="mt-3 text-sm" style={{ color: "var(--brand)" }}>Your email is verified ✓</p>}
      {state === "bad" && <p className="mt-3 text-sm" style={{ color: "var(--coral)" }}>This link is invalid or has expired.</p>}
      <Link href="/" className="mt-5 inline-block text-sm" style={{ color: "var(--brand)" }}>← Home</Link>
    </div>
  );
}
export default function VerifyPage() { return <Suspense><Inner /></Suspense>; }
