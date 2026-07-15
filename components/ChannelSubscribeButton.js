"use client";

import { useEffect, useState } from "react";

// Subscribe to a YouTube channel from its YouToo channel page. Reuses the
// existing /api/subscribe route (same one the watch page and profiles use),
// so subscribing here shows up in /subscriptions and the home feed.
export default function ChannelSubscribeButton({ channelId, channelTitle, channelAvatar, subscriberCount }) {
  const [me, setMe] = useState(null);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/me", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        const user = d?.user || null;
        setMe(user);
        if (user?.handle) {
          fetch("/api/subscribe?channelId=" + encodeURIComponent(channelId), { credentials: "same-origin" })
            .then((r) => r.json())
            .then((s) => { if (s.ok) setSubscribed(!!s.subscribed); })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [channelId]);

  const toggle = async () => {
    if (!me?.handle) { window.location.href = "/login"; return; }
    if (busy) return;
    setBusy(true);
    try {
      const d = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ channelId, channelTitle, channelAvatar, subscriberCount }),
      }).then((r) => r.json()).catch(() => ({}));
      if (d.ok) setSubscribed(!!d.subscribed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={subscribed}
      className={subscribed ? "shrink-0 rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-60" : "btn-brand shrink-0 rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-60"}
      style={subscribed ? { border: "1px solid var(--line-2)", color: "var(--muted)" } : undefined}
    >
      {subscribed ? "Subscribed" : "Subscribe"}
    </button>
  );
}
