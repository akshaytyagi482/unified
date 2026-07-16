"use client";
import { useEffect } from "react";
import posthog from "posthog-js";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    posthog.captureException(error);
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    import("@sentry/nextjs").then((S) => S.captureException(error)).catch(() => {});
  }, [error]);
  return (
    <html lang="en">
      <body style={{ background: "#071310", color: "#e9fbf5", fontFamily: "system-ui, -apple-system, sans-serif", margin: 0 }}>
        <div style={{ maxWidth: 480, margin: "18vh auto 0", textAlign: "center", padding: "0 20px" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Something went wrong</h1>
          <p style={{ color: "#7f9e97", marginTop: 8, fontSize: 14 }}>An unexpected error occurred. You can try again.</p>
          <button onClick={() => reset()} style={{ marginTop: 16, background: "#06e7c4", color: "#04140f", border: "none", borderRadius: 10, padding: "8px 18px", fontWeight: 700, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
