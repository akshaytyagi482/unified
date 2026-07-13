"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

const KEY = "youtoo-active-party";

/**
 * Persistent watch-party miniplayer. Whenever a party is active (started or
 * joined anywhere in the app) and the user is NOT on that party's watch page,
 * this dock keeps it running by embedding the real watch page (?embed=1) in
 * an iframe — full sync, chat and roster included, since the iframe runs its
 * own socket connection. The party only ends when the user explicitly leaves.
 */
export default function PartyDock() {
  const router = useRouter();
  const pathname = usePathname();
  const [party, setParty] = useState(null);
  // Mini = corner video. Expanded = tall overlay where the embedded page's
  // chat/roster/playlist are actually usable — without leaving the current page.
  const [expanded, setExpanded] = useState(false);

  const partyPath = (() => { try { return party ? new URL(party.url, "http://x").pathname : null; } catch { return null; } })();
  const onPartyPage = Boolean(partyPath) && pathname === partyPath;

  // Re-read on every route change: the watch page writes the active party to
  // sessionStorage, so navigating away hands the party over to the dock.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      setParty(saved ? JSON.parse(saved) : null);
    } catch {}
  }, [pathname]);

  useEffect(() => {
    const join = (event) => {
      const url = event.detail?.url;
      if (!url) return;
      const next = { url };
      setParty(next);
      try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      // Feeds "Party Animal" — once per party per session.
      try {
        const partyId = new URL(url, window.location.origin).searchParams.get("party");
        const guard = "youtoo-joined:" + partyId;
        if (partyId && !sessionStorage.getItem(guard)) {
          sessionStorage.setItem(guard, "1");
          fetch("/api/watch/progress", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ event: "party-joined" }) }).catch(() => {});
        }
      } catch {}
    };
    // The embedded watch page reports an explicit leave/kick so the dock closes.
    const onMessage = (e) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "youtoo:party-left") { setParty(null); try { sessionStorage.removeItem(KEY); } catch {} }
    };
    window.addEventListener("youtoo:join-party", join);
    window.addEventListener("message", onMessage);
    return () => { window.removeEventListener("youtoo:join-party", join); window.removeEventListener("message", onMessage); };
  }, []);

  const leave = () => { setParty(null); try { sessionStorage.removeItem(KEY); } catch {} };
  const maximize = () => {
    try {
      const u = new URL(party.url, window.location.origin);
      router.push(u.pathname + u.search);
    } catch {}
  };
  const embedSrc = (() => {
    try {
      const u = new URL(party.url, window.location.origin);
      u.searchParams.set("embed", "1");
      return u.pathname + u.search;
    } catch { return null; }
  })();

  if (!party || onPartyPage || !embedSrc) return null;
  return <div
    className={`fixed z-[60] overflow-hidden rounded-2xl shadow-2xl ${expanded
      ? "inset-x-3 bottom-20 top-16 lg:inset-auto lg:bottom-5 lg:right-5 lg:top-20 lg:w-[620px]"
      : "bottom-20 right-3 w-[min(31rem,calc(100vw-1.5rem))] lg:bottom-5"}`}
    style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}
  >
    <div className="flex items-center gap-3 px-3 py-2">
      <span className="min-w-0 flex-1 truncate text-xs font-semibold">Watch party</span>
      <button onClick={() => setExpanded((v) => !v)} className="text-xs" style={{ color: "var(--brand)" }}>{expanded ? "Mini" : "Expand"}</button>
      <button onClick={maximize} className="text-xs" style={{ color: "var(--brand)" }}>Maximize</button>
      <button onClick={leave} className="text-xs" style={{ color: "var(--coral)" }}>Leave</button>
    </div>
    <iframe src={embedSrc} title="Watch party" className={expanded ? "h-[calc(100%-2.25rem)] w-full border-0" : "aspect-video w-full border-0"} allow="autoplay; encrypted-media; picture-in-picture; camera; microphone" allowFullScreen />
  </div>;
}
