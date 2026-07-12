"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSocket } from "@/lib/useSocket";

const KEY = "youtoo-active-party";

export default function PartyDock() {
  const socket = useSocket();
  const router = useRouter();
  const pathname = usePathname();
  const [party, setParty] = useState(null);
  const [video, setVideo] = useState(null);
  const [me, setMe] = useState(null);

  // While the user is on the party's own watch page, WatchPlayer owns the
  // party (join/leave on the shared socket) — the dock must fully step aside.
  const partyPath = (() => { try { return party ? new URL(party.url, "http://x").pathname : null; } catch { return null; } })();
  const onPartyPage = Boolean(partyPath) && pathname === partyPath;

  useEffect(() => {
    try { const saved = sessionStorage.getItem(KEY); if (saved) setParty(JSON.parse(saved)); } catch {}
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
    window.addEventListener("youtoo:join-party", join);
    return () => window.removeEventListener("youtoo:join-party", join);
  }, []);

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => {}); }, []);
  useEffect(() => {
    if (!party) return;
    let alive = true;
    const url = new URL(party.url);
    const slug = url.pathname.split("/").pop();
    fetch("/api/videos?slug=" + encodeURIComponent(slug), { credentials: "same-origin" }).then((r) => r.json()).then((d) => alive && setVideo(d.video || null)).catch(() => alive && setVideo(null));
    return () => { alive = false; setVideo(null); };
  }, [party]);
  useEffect(() => {
    if (!socket || !party || !me?.handle || onPartyPage) return;
    const partyId = new URL(party.url, window.location.origin).searchParams.get("party");
    if (!partyId) return;
    if (me.shareWatching !== false) socket.emit("presence:watching", partyId);
    socket.emit("party:join", { partyId, user: { handle: me.handle, name: me.name || me.handle } });
    return () => { socket.emit("party:leave", partyId); socket.emit("presence:watching", null); };
  }, [socket, party, me, onPartyPage]);

  const leave = () => { setParty(null); try { sessionStorage.removeItem(KEY); } catch {} };
  const maximize = () => {
    try {
      const u = new URL(party.url, window.location.origin);
      router.push(u.pathname + u.search);
    } catch {}
  };
  if (!party || onPartyPage) return null;
  return <div className="fixed bottom-20 right-3 z-[60] w-[min(31rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl shadow-2xl lg:bottom-5" style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}>
    <div className="flex items-center gap-2 px-3 py-2"><span className="min-w-0 flex-1 truncate text-xs font-semibold">Watch party</span><button onClick={maximize} className="text-xs" style={{ color: "var(--brand)" }}>Maximize</button><button onClick={leave} className="text-xs" style={{ color: "var(--coral)" }}>Leave</button></div>
    {video ? <iframe src={`https://www.youtube.com/embed/${video.youtubeId}?autoplay=1`} title="Watch party video" className="aspect-video w-full border-0" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /> : <div className="grid aspect-video place-items-center text-xs" style={{ color: "var(--muted)" }}>Loading party video…</div>}
  </div>;
}
