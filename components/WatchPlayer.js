"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSocket } from "@/lib/useSocket";

/* Load the YouTube IFrame Player API once, shared across the app. */
let ytReady = null;
function loadYT() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytReady) return ytReady;
  ytReady = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (typeof prev === "function") prev(); resolve(window.YT); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return ytReady;
}

const FILTERS = {
  none: "none", mono: "grayscale(1) contrast(1.05)", negative: "invert(1) hue-rotate(180deg)",
  warm: "sepia(.35) saturate(1.4) hue-rotate(-12deg)", vivid: "saturate(1.8) contrast(1.1)",
  cool: "saturate(1.2) hue-rotate(25deg) brightness(1.03)", noir: "grayscale(1) contrast(1.5) brightness(.9)",
};
const EMOJIS = ["😍", "🤯", "🔥", "😂", "😢", "👏", "💯", "👀"];
const av = (id, w = 64) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;
function clock(s) {
  if (!isFinite(s) || s < 0) s = 0;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
}

export default function WatchPlayer({ video, initialParty = "" }) {
  const socket = useSocket();
  const sharedParty = String(initialParty || "").trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  const partyId = sharedParty || video.slug;
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const applyingRemote = useRef(false);
  const lastAnchor = useRef(0);
  const playingRef = useRef(false);
  const partyOpenRef = useRef(Boolean(sharedParty));

  const [me, setMe] = useState(null);
  const [partyOpen, setPartyOpen] = useState(Boolean(sharedParty));
  const [ready, setReady] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(video.durationSeconds || 0);
  const [filter, setFilter] = useState("none");
  const [picker, setPicker] = useState(false);
  const [connected, setConnected] = useState(false);
  const [members, setMembers] = useState(1);
  const [pins, setPins] = useState(() =>
    (video.timestampReactions || []).map((r, i) => ({ id: r._id || "seed" + i, t: r.t || 0, emoji: r.emoji || "📍", note: r.note || "", who: r.authorName || "friend" }))
  );
  const [chat, setChat] = useState([]);
  const [draft, setDraft] = useState("");
  const cap = 30;
  const myName = me?.name || me?.handle || "You";

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => {}); }, []);
  useEffect(() => { if (sharedParty) setPartyOpen(true); }, [sharedParty]);
  useEffect(() => {
    partyOpenRef.current = partyOpen;
    if (!partyOpen) {
      setConnected(false);
      setMembers(1);
      setChat([]);
    }
  }, [partyOpen]);

  /* Create the real YouTube player for this video. */
  useEffect(() => {
    let poll, cancelled = false;
    loadYT().then((YT) => {
      if (cancelled || !YT || !containerRef.current) return;
      const player = new YT.Player(containerRef.current, {
        width: "100%", height: "100%", videoId: video.youtubeId,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, controls: 1, origin: window.location.origin },
        events: {
          onReady: () => { setReady(true); const d = player.getDuration && player.getDuration(); if (d) setDur(d); },
          onStateChange: (e) => {
            const S = window.YT.PlayerState;
            if (e.data === S.PLAYING) { playingRef.current = true; emitAnchor(true); }
            else if (e.data === S.PAUSED) { playingRef.current = false; emitAnchor(false); }
            else if (e.data === S.ENDED) { playingRef.current = false; }
          },
        },
      });
      playerRef.current = player;
      poll = setInterval(() => {
        const p = playerRef.current; if (!p || !p.getCurrentTime) return;
        const ct = p.getCurrentTime() || 0; const d = (p.getDuration && p.getDuration()) || 0;
        setT(ct); if (d) setDur(d);
        if (partyOpenRef.current && playingRef.current && socket && !applyingRemote.current && Math.abs(ct - lastAnchor.current) >= 3) {
          lastAnchor.current = ct; socket.emit("party:anchor", { partyId, anchor: ct, isPlaying: true });
        }
      }, 350);
    });
    return () => { cancelled = true; if (poll) clearInterval(poll); const p = playerRef.current; try { p && p.destroy && p.destroy(); } catch {} playerRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.youtubeId]);

  function emitAnchor(isPlaying) {
    const p = playerRef.current; if (!partyOpenRef.current || !p || !socket || applyingRemote.current) return;
    const ct = p.getCurrentTime ? p.getCurrentTime() : 0; lastAnchor.current = ct;
    socket.emit("party:anchor", { partyId, anchor: ct, isPlaying });
  }

  /* Join the party rooms + wire live sync, members, chat, reactions. */
  useEffect(() => {
    if (!partyOpen) return;
    if (!socket) {
      setConnected(false);
      return;
    }
    setConnected(true);
    socket.emit("presence:hello", { handle: me?.handle || "you", name: myName });
    socket.emit("presence:watching", partyId);
    socket.emit("party:join", { partyId, user: { name: myName } });
    socket.emit("video:join", partyId);
    socket.emit("chat:room", partyId);

    const onSync = ({ anchor, isPlaying }) => {
      const p = playerRef.current; if (!p || !p.seekTo) return;
      applyingRemote.current = true;
      try {
        const cur = p.getCurrentTime ? p.getCurrentTime() : 0;
        if (Math.abs(cur - anchor) > 1.5) p.seekTo(anchor, true);
        if (isPlaying) p.playVideo && p.playVideo(); else p.pauseVideo && p.pauseVideo();
      } catch {}
      setTimeout(() => { applyingRemote.current = false; }, 600);
    };
    const onMembers = (n) => setMembers(typeof n === "number" ? n : 1);
    const onChat = (line) => setChat((c) => (line?.id && c.some((x) => x.id === line.id) ? c : [...c, line]));
    const onReaction = ({ videoSlug, reaction }) => {
      if (videoSlug !== partyId) return;
      if (reaction?.authorName && reaction.authorName === myName) return; // already shown optimistically
      setPins((p) => [...p, { id: "live" + Date.now() + Math.random(), t: reaction.t || 0, emoji: reaction.emoji || "📍", note: reaction.note || "", who: reaction.authorName || "friend" }]);
    };
    socket.on("party:sync", onSync);
    socket.on("party:members", onMembers);
    socket.on("chat:message", onChat);
    socket.on("reaction:new", onReaction);
    return () => { socket.off("party:sync", onSync); socket.off("party:members", onMembers); socket.off("chat:message", onChat); socket.off("reaction:new", onReaction); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, partyId, me, partyOpen]);

  const seekTo = (sec) => { const p = playerRef.current; if (p && p.seekTo) { p.seekTo(sec, true); p.playVideo && p.playVideo(); } };

  const dropPin = async (emoji) => {
    const p = playerRef.current; const at = p && p.getCurrentTime ? p.getCurrentTime() : t;
    setPicker(false);
    setPins((prev) => [...prev, { id: "me" + Date.now(), t: at, emoji, note: "", who: myName }]);
    if (partyOpen && socket) socket.emit("reaction:add", { videoSlug: partyId, reaction: { t: at, emoji, note: "", authorName: myName } });
    try { await fetch("/api/reactions", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ slug: partyId, t: at, emoji }) }); } catch {}
  };

  const sendChat = () => {
    if (!partyOpen || !draft.trim()) return;
    const line = { id: "c" + Date.now() + Math.random(), who: myName, body: draft.trim() };
    setChat((c) => [...c, line]);
    if (socket) socket.emit("chat:message", { room: partyId, line });
    setDraft("");
  };

  const pct = dur ? Math.min(100, (t / dur) * 100) : 0;

  return (
    <div className={`grid gap-6 ${partyOpen ? "lg:grid-cols-[1fr_320px]" : ""}`}>
      {/* ---- Left: real YouTube player ---- */}
      <div>
        <div className="relative overflow-hidden rounded-2xl bg-black" style={{ border: "1px solid var(--line-2)" }}>
          <div className="aspect-video w-full" style={{ filter: FILTERS[filter] }}>
            <div ref={containerRef} className="h-full w-full" />
          </div>
          {!ready && <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm" style={{ color: "var(--muted)" }}>Loading player…</div>}
        </div>

        {/* Reactions timeline — friend pins bound to real time, click to jump */}
        <div className="card mt-3 p-3">
          <div className="mb-1 flex items-center gap-3 text-xs">
            <span className="rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>reactions</span>
            <span className="font-mono" style={{ color: "var(--muted)" }}>{clock(t)} / {clock(dur)}</span>
            <button onClick={() => setPicker((p) => !p)} className="ml-auto rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>📍 React here</button>
          </div>
          <div onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seekTo(((e.clientX - r.left) / r.width) * (dur || 0)); }}
            className="relative mt-2 h-2 cursor-pointer rounded-full" style={{ background: "var(--panel-3)" }}>
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%`, background: "var(--brand)" }} />
            <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${pct}%`, background: "#fff", border: "1px solid var(--brand)" }} />
            {pins.map((pin) => (
              <div key={pin.id} className="group absolute -top-1 -translate-x-1/2" style={{ left: `${dur ? (pin.t / dur) * 100 : 0}%` }}
                onClick={(e) => { e.stopPropagation(); seekTo(pin.t); }} title={`${pin.who}: ${pin.note || "reacted"}`}>
                <span className="block cursor-pointer text-sm leading-none">{pin.emoji}</span>
                <span className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded px-2 py-1 text-[11px] group-hover:block" style={{ background: "#000", color: "#fff" }}>
                  <b>{pin.who}</b>{pin.note ? " · " + pin.note : ""} · {clock(pin.t)}
                </span>
              </div>
            ))}
          </div>
          {picker && (
            <div className="mt-2 flex gap-1.5 rounded-lg p-2" style={{ background: "var(--panel-3)" }}>
              {EMOJIS.map((e) => <button key={e} onClick={() => dropPin(e)} className="text-lg transition-transform hover:scale-125">{e}</button>)}
            </div>
          )}
        </div>

        {/* Personal video filter — yours only */}
        <div className="card mt-3 p-3">
          <div className="mb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>Video filter — yours only</div>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(FILTERS).map((f) => <button key={f} onClick={() => setFilter(f)} className="chip capitalize" data-active={filter === f ? "true" : "false"}>{f}</button>)}
          </div>
          <div className="mt-2 text-[11px]" style={{ color: "var(--muted)" }}>Captions, quality and speed live in the player’s own ⚙ menu — each viewer sets their own, without affecting the party.</div>
        </div>

        {!partyOpen && (
          <div className="mt-3">
            <button onClick={() => setPartyOpen(true)} className="btn-brand rounded-xl px-5 py-2.5 text-sm">
              Start a watch party
            </button>
          </div>
        )}

        {/* Meta */}
        <div className="mt-4">
          <h1 className="font-display text-xl font-bold leading-snug">{video.title}</h1>
          <div className="mt-2 flex items-center gap-3">
            <img src={video.channelAvatar || av("photo-1520975916090-3105956dac38")} alt="" className="h-10 w-10 rounded-full object-cover" />
            <div className="flex-1"><div className="text-sm font-semibold">{video.channelName}</div><div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{(video.views || 0).toLocaleString()} views</div></div>
            <Link href="/clubs" className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Visit club</Link>
          </div>
          {video.description && <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{video.description}</p>}
        </div>
      </div>

      {/* ---- Right: watch party ---- */}
      {partyOpen && <div className="space-y-4">
        <div className="card p-4">
          <div className="flex items-center justify-between"><h2 className="font-display text-sm font-bold">Watch Party</h2><span className="font-mono text-[11px]" style={{ color: "var(--brand)" }}>{members}/{cap}</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--panel-3)" }}><div className="h-full rounded-full" style={{ width: `${(members / cap) * 100}%`, background: "var(--brand)" }} /></div>
          <p className="mt-3 text-[11px]" style={{ color: "var(--muted)" }}>Everyone watches together — play, pause and seek stay in sync. Captions, speed, quality and filters stay personal.</p>
          <div className="mt-2 font-mono text-[10px]" style={{ color: connected ? "var(--brand)" : "var(--muted)" }}>{connected ? "● live sync connected" : "○ local mode — run `npm run socket` for real sync"}</div>
        </div>

        <div className="card flex h-80 flex-col p-4">
          <h3 className="mb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>Party chat</h3>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {chat.length === 0 && <div className="text-[11px]" style={{ color: "var(--muted-2)" }}>Say hi to the party…</div>}
            {chat.map((c, i) => (
              <div key={c.id || i} className="text-sm"><span className="font-semibold" style={{ color: c.who === myName ? "var(--brand)" : "var(--ink)" }}>{c.who}</span> <span style={{ color: "var(--muted)" }}>{c.body}</span></div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder="Message the party…" className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)" }} />
            <button onClick={sendChat} className="btn-brand rounded-lg px-3 text-sm">Send</button>
          </div>
        </div>
      </div>}
    </div>
  );
}
