"use client";

import { useEffect, useState } from "react";
import { useSocket } from "@/lib/useSocket";

const KEY = "youtoo-active-party";

export default function PartyDock() {
  const socket = useSocket();
  const [party, setParty] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [video, setVideo] = useState(null);
  const [me, setMe] = useState(null);

  useEffect(() => {
    try { const saved = sessionStorage.getItem(KEY); if (saved) setParty(JSON.parse(saved)); } catch {}
    const join = (event) => {
      const url = event.detail?.url;
      if (!url) return;
      const next = { url };
      setParty(next); setExpanded(false);
      try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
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
    if (!socket || !party || !me?.handle) return;
    const partyId = new URL(party.url).searchParams.get("party");
    if (!partyId) return;
    socket.emit("presence:watching", partyId);
    socket.emit("party:join", { partyId, user: { handle: me.handle, name: me.name || me.handle } });
    return () => { socket.emit("party:leave", partyId); socket.emit("presence:watching", null); };
  }, [socket, party, me]);

  const leave = () => { setParty(null); setExpanded(false); try { sessionStorage.removeItem(KEY); } catch {} };
  if (!party) return null;
  return <div className={`fixed z-[60] overflow-hidden rounded-2xl shadow-2xl ${expanded ? "inset-3 sm:inset-10" : "bottom-20 right-3 w-[min(31rem,calc(100vw-1.5rem))] lg:bottom-5"}`} style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}>
    <div className="flex items-center gap-2 px-3 py-2"><span className="min-w-0 flex-1 truncate text-xs font-semibold">Watch party</span><button onClick={() => setExpanded((v) => !v)} className="text-xs" style={{ color: "var(--brand)" }}>{expanded ? "Mini player" : "Maximize"}</button><button onClick={leave} className="text-xs" style={{ color: "var(--coral)" }}>Leave</button></div>
    {video ? <iframe src={`https://www.youtube.com/embed/${video.youtubeId}?autoplay=1`} title="Watch party video" className={expanded ? "h-[calc(100%-2.5rem)] min-h-[280px] w-full border-0" : "aspect-video w-full border-0"} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /> : <div className="grid aspect-video place-items-center text-xs" style={{ color: "var(--muted)" }}>Loading party video…</div>}
  </div>;
}
