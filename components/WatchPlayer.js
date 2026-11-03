"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRealtimeStatus, useSocket } from "@/lib/useSocket";
import { WebcamStageProvider, useWebcamStage, Tile } from "@/components/WebcamStageContext";
import { parseYouTubeId, ytThumb } from "@/lib/youtube";
import { PartyPopper, ThumbsUp, ThumbsDown, Share2, Play, Hand, Check, ChevronUp, ChevronDown, RectangleHorizontal, MessageSquare, ListMusic, Users, PanelRightOpen, PanelRightClose } from "lucide-react";
import posthog from "posthog-js";

let ytReady = null;
function loadYT() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytReady) return ytReady;
  ytReady = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (typeof prev === "function") prev(); resolve(window.YT); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { ytReady = null; reject(new Error("YouTube player API failed to load.")); };
    document.head.appendChild(s);
  });
  return ytReady;
}

const FILTERS = {
  none: "none",
  mono: "grayscale(1) contrast(1.05)",
  negative: "invert(1) hue-rotate(180deg)",
  warm: "sepia(.35) saturate(1.4) hue-rotate(-12deg)",
  vivid: "saturate(1.8) contrast(1.1)",
  cool: "saturate(1.2) hue-rotate(25deg) brightness(1.03)",
  noir: "grayscale(1) contrast(1.5) brightness(.9)",
};
const EMOJIS = ["😍", "🤯", "🔥", "😂", "😢", "👏", "💯", "👀"];

function clock(s) {
  if (!isFinite(s) || s < 0) s = 0;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
}

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const ms = Date.now() - new Date(dateStr).getTime();
  if (!isFinite(ms) || ms < 0) return "";
  const d = Math.floor(ms / 86400000);
  if (d < 1) return "today";
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  if (d < 365) { const m = Math.floor(d / 30); return `${m} month${m === 1 ? "" : "s"} ago`; }
  const y = Math.floor(d / 365);
  return `${y} year${y === 1 ? "" : "s"} ago`;
}

function fmtCount(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n || 0);
}

// Hashtags in descriptions become search links (the mockup's #kingkrool tags).
function Description({ text }) {
  const parts = String(text).split(/(#[\p{L}\p{N}_]+)/u);
  return parts.map((part, i) =>
    part.startsWith("#") && part.length > 1
      ? <Link key={i} href={`/search?q=${encodeURIComponent(part.slice(1))}`} prefetch={false} style={{ color: "var(--brand)" }}>{part}</Link>
      : <span key={i}>{part}</span>
  );
}

function Avatar({ src, name, size = "h-10 w-10" }) {
  return src ? <img src={src} alt="" className={`${size} rounded-full object-cover`} /> : <span className={`grid ${size} place-items-center rounded-full text-sm font-bold`} style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(name || "?").charAt(0).toUpperCase()}</span>;
}

function WebcamStrip() {
  const { onStage, peers, localStream, camOn, micOn, hasCam, stage, note, joinStage, leaveStage, toggle, isEmbed } = useWebcamStage();
  if (isEmbed) return null;
  if (!onStage) {
    return (
      <div className="card mt-3 p-4">
        <div className="text-xs font-semibold" style={{ color: "var(--muted)" }}>Cameras &amp; voice</div>
        <div className="mt-2 flex gap-2">
          <button onClick={() => joinStage(true)} className="btn-brand flex-1 rounded-lg py-2 text-xs"><span className="inline-flex items-center justify-center gap-1.5">Join with camera</span></button>
          <button onClick={() => joinStage(false)} className="flex-1 rounded-lg py-2 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Voice only</button>
        </div>
        <p className="mt-2 text-[10px]" style={{ color: "var(--muted-2)" }}>Peer-to-peer — your video goes straight to your friends, never through our servers.</p>
      </div>
    );
  }
  return (
    <div className="card mt-3 p-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold" style={{ color: "var(--muted)" }}>Cameras &amp; voice</div>
        <span className="font-mono text-[10px]" style={{ color: "var(--muted-2)" }}>{stage.count}/{stage.cap} on stage</span>
      </div>
      {note && <div className="mt-2 text-[11px]" style={{ color: "var(--coral)" }}>{note}</div>}
      <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
        <Tile stream={localStream} isSelf />
        {peers.map((p) => <Tile key={p.sid} stream={p.stream} label={p.name} />)}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {hasCam && <button onClick={() => toggle("cam")} className="flex-1 rounded-lg py-1.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: camOn ? "var(--brand)" : "var(--muted)" }}>{camOn ? "Cam on" : "Cam off"}</button>}
        <button onClick={() => toggle("mic")} className="flex-1 rounded-lg py-1.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: micOn ? "var(--brand)" : "var(--muted)" }}>{micOn ? "Muted" : "Mic on"}</button>
        <button onClick={leaveStage} className="flex-1 rounded-lg py-1.5 text-[11px] font-semibold" style={{ border: "1px solid var(--coral)", color: "var(--coral)" }}>Leave stage</button>
      </div>
    </div>
  );
}

export default function WatchPlayer({ video, initialParty = "", startParty = false, startAt = 0, tab = "chat", nextVideo = null }) {
  const socket = useSocket();
  const realtimeStatus = useRealtimeStatus();
  const sharedParty = String(initialParty || "").trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  const partyId = sharedParty || video.slug;
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const applyingRemote = useRef(false);
  const lastAnchor = useRef(0);
  const playingRef = useRef(false);
  const partyOpenRef = useRef(Boolean(sharedParty));
  const joinTs = useRef(null);
  const lastSyncTs = useRef(0);
  const lastRosterCount = useRef(0);
  const inviteAcceptedFired = useRef(false);
  const startPartyHandled = useRef(false);

  const [me, setMe] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const meRef = useRef(null);
  const watchedRef = useRef(0); // seconds of real playback not yet reported
  const [isEmbed, setIsEmbed] = useState(false);
  const [partyTab, setPartyTab] = useState(tab);
  const [partyPanelOpen, setPartyPanelOpen] = useState(true);
  useEffect(() => { setPartyTab(tab); }, [tab]);
  const [partyOpen, setPartyOpen] = useState(Boolean(sharedParty));
  const [showInvitePrompt, setShowInvitePrompt] = useState(false);
  const [partyCreating, setPartyCreating] = useState(false);
  const [ready, setReady] = useState(false);
  const [playerError, setPlayerError] = useState("");
  const [playerAttempt, setPlayerAttempt] = useState(0);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(video.durationSeconds || 0);
  const [filter, setFilter] = useState("none");

  // Dynamic /watch/[id] navigations can preserve the previous scroll position.
  // Put the player at the top whenever a video page is entered.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [video.slug]);
  const [picker, setPicker] = useState(false);
  const [connected, setConnected] = useState(false);
  const [members, setMembers] = useState(1);
  const [roster, setRoster] = useState([]);
  const [hostHandle, setHostHandle] = useState("");
  const [pins, setPins] = useState(() => (video.timestampReactions || []).map((r, i) => ({ id: r._id || "pin" + i, t: r.t || 0, emoji: r.emoji || "📍", note: r.note || "", who: r.authorName || "friend" })));
  const [noteDraft, setNoteDraft] = useState("");
  const [chat, setChat] = useState([]);
  const [draft, setDraft] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [playlists, setPlaylists] = useState([]);
  const [convos, setConvos] = useState([]);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [copyNote, setCopyNote] = useState("");
  const [inviteHandle, setInviteHandle] = useState("");
  const [guestName, setGuestName] = useState(""); // link-invited visitor's nickname
  const [guestDraft, setGuestDraft] = useState("");
  const [isPublic, setIsPublic] = useState(false); // host's choice: list the party?
  const isPublicRef = useRef(false);
  const [queue, setQueue] = useState([]); // party playlist (host curates)
  const [nowPlaying, setNowPlaying] = useState(null); // set when the party advances
  const [queueDraft, setQueueDraft] = useState("");
  const [queueResults, setQueueResults] = useState([]); // in-sidebar search results
  const [queueSearching, setQueueSearching] = useState(false);
  const [suggestions, setSuggestions] = useState([]); // member picks awaiting host approval
  const [rating, setRating] = useState({ likes: 0, dislikes: 0, myRating: null });
  const [theater, setTheater] = useState(false); // wide-player layout
  const [peopleOpen, setPeopleOpen] = useState(true); // party member list collapsed/expanded
  const [myFriends, setMyFriends] = useState([]); // presence-annotated
  const [waved, setWaved] = useState({}); // handle -> true after waving
  const [descOpen, setDescOpen] = useState(false);
  const queueRef = useRef([]);
  const isHostRef = useRef(false);
  const partySyncRef = useRef({ anchor: 0, isPlaying: true });
  const socketRef = useRef(null);
  const currentIdRef = useRef(video.youtubeId);
  const cap = 30;
  const myName = me?.name || me?.handle || guestName || "You";
  const getDevice = () => (typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches ? "mobile" : "desktop");
  useEffect(() => { isPublicRef.current = isPublic; }, [isPublic]);
  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => { socketRef.current = socket; }, [socket]);

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => setMe(null)).finally(() => setAuthChecked(true)); }, []);
  const videoOpenedFired = useRef(false);
  useEffect(() => {
    if (videoOpenedFired.current) return;
    videoOpenedFired.current = true;
    posthog.capture("video_opened", { videoId: video.slug, youtubeId: video.youtubeId, channelId: video.channelId, category: video.category || "", source: "direct" });
  }, [video.slug, video.youtubeId, video.channelId, video.category]);
  useEffect(() => { meRef.current = me; }, [me]);
  // Guests keep their nickname across pages (and inside the party dock's iframe).
  useEffect(() => { try { const n = sessionStorage.getItem("youtoo-guest-name"); if (n) setGuestName(n); } catch {} }, []);
  useEffect(() => { try { setTheater(localStorage.getItem("youtoo:theater") === "1"); } catch {} }, []);
  useEffect(() => { try { if (localStorage.getItem("youtoo:party-people") === "0") setPeopleOpen(false); } catch {} }, []);
  useEffect(() => { try { if (localStorage.getItem("youtoo:party-panel") === "0") setPartyPanelOpen(false); } catch {} }, []);
  const togglePeople = () => {
    setPeopleOpen((v) => { try { localStorage.setItem("youtoo:party-people", v ? "0" : "1"); } catch {} return !v; });
  };
  const togglePartyPanel = () => {
    setPartyPanelOpen((open) => {
      try { localStorage.setItem("youtoo:party-panel", open ? "0" : "1"); } catch {}
      return !open;
    });
  };
  useEffect(() => {
    fetch("/api/rate?slug=" + encodeURIComponent(video.slug), { credentials: "same-origin" })
      .then((r) => r.json()).then((d) => { if (d.ok) setRating({ likes: d.likes, dislikes: d.dislikes, myRating: d.myRating }); }).catch(() => {});
  }, [video.slug]);
  const rate = async (action) => {
    if (!me?.handle) { window.location.href = "/login"; return; }
    const wasRated = rating.myRating === action;
    const d = await fetch("/api/rate", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ slug: video.slug, action, title: video.title, thumbnail: video.thumbnail }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) {
      setRating({ likes: d.likes, dislikes: d.dislikes, myRating: d.myRating });
      if (!wasRated && d.myRating === action) {
        posthog.capture(action === "like" ? "video_liked" : "video_disliked", { videoId: video.slug, channelId: video.channelId, category: video.category || "" });
      }
    }
  };
  const shareVideo = async () => {
    const url = `${window.location.origin}/watch/${video.slug}`;
    try {
      if (navigator.share) { await navigator.share({ title: video.title, url }); posthog.capture("video_shared", { videoId: video.slug, method: "share_api" }); return; }
      await navigator.clipboard.writeText(url);
      setCopyNote("Link copied."); setTimeout(() => setCopyNote(""), 2000);
      posthog.capture("video_shared", { videoId: video.slug, method: "clipboard" });
    } catch {}
  };
  const toggleTheater = () => {
    setTheater((v) => { try { localStorage.setItem("youtoo:theater", v ? "0" : "1"); } catch {} return !v; });
  };
  useEffect(() => { if (guestName) try { sessionStorage.setItem("youtoo-guest-name", guestName); } catch {} }, [guestName]);
  // While a party is open, remember it so PartyDock keeps it running when the
  // user navigates elsewhere. Only an explicit Leave (or a kick) clears it.
  useEffect(() => {
    if (!partyOpen) return;
    try { sessionStorage.setItem("youtoo-active-party", JSON.stringify({ url: `${window.location.origin}/watch/${video.slug}?party=${encodeURIComponent(partyId)}` })); } catch {}
  }, [partyOpen, partyId, video.slug]);
  const endPartySession = () => {
    try { sessionStorage.removeItem("youtoo-active-party"); sessionStorage.removeItem("youtoo-party-host"); } catch {}
    // Inside the dock's iframe, tell the parent so the dock closes too.
    try { if (window.self !== window.top) window.parent.postMessage({ type: "youtoo:party-left" }, window.location.origin); } catch {}
  };
  useEffect(() => {
    if (window.self === window.top) return;
    document.body.dataset.partyEmbed = "true";
    setIsEmbed(true);
    return () => { delete document.body.dataset.partyEmbed; };
  }, []);
  useEffect(() => {
    if (sharedParty) {
      setPartyOpen(true);
      posthog.capture("watch_party_joined", {
        partyId,
        isPublic: isPublicRef.current,
        authenticated: Boolean(me?.handle),
        source: "invite_link",
        device: getDevice()
      });
    }
  }, [sharedParty]);
  useEffect(() => {
    if (!startParty || sharedParty || !authChecked || !ready || startPartyHandled.current) return;
    if (!socket && (realtimeStatus === "idle" || realtimeStatus === "connecting")) return;
    startPartyHandled.current = true;
    const startFromHome = async () => {
      if (!socket) {
        setCopyNote("Live watch parties are temporarily unavailable. You can still watch this video.");
        return;
      }
      if (!(await canStartParty())) return;
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete("startParty");
        window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      } catch {}
      beginParty("home_hero");
    };
    startFromHome();
  }, [startParty, sharedParty, partyId, authChecked, ready, me?.handle, isPublic, video.youtubeId, playerError, socket, realtimeStatus]);

  // Broadcast what I'm watching — party or not — so friends see the video
  // (not just "online") and can jump in. Opt-out via the shareWatching toggle.
  useEffect(() => {
    if (!socket || !me?.handle || me?.shareWatching === false) return;
    const announce = () => {
      socket.emit("presence:hello", { handle: me.handle, name: me.name || me.handle });
      // party set only when an actual party is open — friends see "Watch"
      // (tag along on the same video) vs "Join" (enter the party).
      socket.emit("presence:watching", { slug: video.slug, party: partyOpen ? partyId : null });
    };
    announce();
    socket.on("connect", announce); // survive reconnects
    return () => { socket.off("connect", announce); socket.emit("presence:watching", null); };
  }, [socket, me, video.slug, partyOpen, partyId]);
  // Count joining someone's party once per party (feeds "Party Animal").
  useEffect(() => {
    if (!sharedParty || !me?.handle) return;
    const key = "youtoo-joined:" + sharedParty;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    fetch("/api/watch/progress", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ event: "party-joined" }) }).catch(() => {});
  }, [sharedParty, me]);
  useEffect(() => {
    partyOpenRef.current = partyOpen;
    if (!partyOpen) { setConnected(false); setMembers(1); setRoster([]); setHostHandle(""); setChat([]); setQueue([]); setNowPlaying(null); setSuggestions([]); }
  }, [partyOpen]);
  useEffect(() => {
    if (!partyOpen || !socket) return;
    const heartbeat = () => { if (isHostRef.current) socket.emit("party:heartbeat", { partyId }); };
    const timer = setInterval(heartbeat, 30_000);
    return () => clearInterval(timer);
  }, [partyOpen, socket, partyId]);
  useEffect(() => {
    if (!me) return;
    fetch("/api/playlists", { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setPlaylists(d.playlists || []); }).catch(() => {});
    fetch("/api/messages", { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setConvos(d.conversations || []); }).catch(() => {});
    fetch("/api/friends", { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setMyFriends(d.friends || []); }).catch(() => {});
  }, [me]);
  // Friends watching THIS video right now, and friends online to invite.
  const friendsWatchingThis = myFriends.filter((f) => f.presence === "watching" && f.watching === video.slug && f.handle !== me?.handle);
  const friendsOnline = myFriends.filter((f) => (f.presence || "offline") !== "offline");
  const wave = async (f) => {
    setWaved((w) => ({ ...w, [f.handle]: true }));
    await fetch("/api/wave", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ toHandle: f.handle, slug: video.slug, title: video.title }) }).catch(() => {});
  };
  useEffect(() => {
    if (!video.channelId) return;
    fetch("/api/subscribe?channelId=" + encodeURIComponent(video.channelId), { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setSubscribed(!!d.subscribed); }).catch(() => {});
  }, [video.channelId]);

  useEffect(() => {
    let poll, cancelled = false, readinessTimer;
    setReady(false);
    setPlayerError("");
    setAutoplayBlocked(false);
    readinessTimer = window.setTimeout(() => {
      if (cancelled) return;
      const message = "The player did not start. Your connection or a content blocker may be preventing YouTube from loading.";
      setReady(true);
      setPlayerError(message);
      posthog.capture("video_player_error", { video_id: video.youtubeId, error_code: "player_ready_timeout", source: "iframe_api" });
    }, 12000);
    loadYT().then((YT) => {
      if (cancelled || !YT || !containerRef.current) return;
      const player = new YT.Player(containerRef.current, {
        width: "100%",
        height: "100%",
        videoId: video.youtubeId,
        // startAt = resume point from watch history; party sync overrides it.
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, controls: 1, autoplay: 1, mute: 1, origin: window.location.origin, ...(startAt > 0 && !sharedParty ? { start: Math.floor(startAt) } : {}) },
        events: {
          onReady: () => {
            clearTimeout(readinessTimer);
            setReady(true);
            setPlayerError("");
            const d = player.getDuration && player.getDuration(); if (d) setDur(d);
            // Muted autoplay is permitted by more browsers; sound can be enabled
            // by the viewer with the player's controls after playback begins.
            try { player.mute(); player.playVideo(); } catch {}
          },
          onAutoplayBlocked: () => setAutoplayBlocked(true),
          onError: (event) => {
            clearTimeout(readinessTimer);
            const messages = {
              2: "This video link is invalid.",
              5: "YouTube could not play this video in the embedded player.",
              100: "This video is unavailable or private.",
              101: "The video owner does not allow playback on other websites.",
              150: "The video owner does not allow playback on other websites.",
              153: "YouTube could not verify this embedded player. Try opening the video on YouTube.",
            };
            const message = messages[event.data] || "YouTube could not load this video. Your network or a content blocker may be interfering.";
            setPlayerError(message);
            posthog.capture("video_player_error", { video_id: video.youtubeId, error_code: String(event.data ?? "unknown"), source: "youtube_iframe" });
            if (partyOpenRef.current) {
              socketRef.current?.emit("party:leave", { partyId, abandonHost: true });
              setPartyOpen(false);
              setShowInvitePrompt(false);
              endPartySession();
            }
          },
          onStateChange: (e) => {
            const S = window.YT.PlayerState;
            if (e.data === S.PLAYING) setAutoplayBlocked(false);
            // Viewers can use YouTube's local controls, but cannot change the
            // shared timeline. Immediately return them to the host's state.
            if (partyOpenRef.current && !isHostRef.current && !applyingRemote.current && (e.data === S.PLAYING || e.data === S.PAUSED)) {
              const sync = partySyncRef.current;
              applyingRemote.current = true;
              try {
                player.seekTo(sync.anchor || 0, true);
                if (sync.isPlaying) player.playVideo(); else player.pauseVideo();
              } catch {}
              setTimeout(() => { applyingRemote.current = false; }, 600);
              return;
            }
            if (e.data === S.PLAYING) { playingRef.current = true; if (partyOpenRef.current) posthog.capture("watch_party_resume", { partyId }); emitAnchor(true); }
            else if (e.data === S.PAUSED) { playingRef.current = false; if (partyOpenRef.current) posthog.capture("watch_party_pause", { partyId }); emitAnchor(false); }
            else if (e.data === S.ENDED) {
              playingRef.current = false;
              posthog.capture("video_completed", { videoId: video.slug, watch_seconds: Math.round(dur || 0) });
              const next = queueRef.current[0];
              if (partyOpenRef.current && isHostRef.current && next && socketRef.current) {
                socketRef.current.emit("party:play", { partyId, id: next.id });
              }
            }
          },
        },
      });
      playerRef.current = player;
      poll = setInterval(() => {
        const p = playerRef.current;
        if (!p || !p.getCurrentTime) return;
        const ct = p.getCurrentTime() || 0;
        const d = (p.getDuration && p.getDuration()) || 0;
        setT(ct); if (d) setDur(d);
        // Watch-time heartbeat -> hoursWatched, partyHours, categories explored.
        if (playingRef.current && meRef.current?.handle) {
          watchedRef.current += 0.35;
          if (watchedRef.current >= 30) {
            const seconds = Math.round(watchedRef.current);
            watchedRef.current = 0;
            const payload = {
              seconds,
              category: video.category || "",
              inParty: partyOpenRef.current,
              // History entry rides every heartbeat: keeps resume point fresh.
              video: { slug: video.slug, title: video.title, thumbnail: video.thumbnail },
              position: Math.round(ct),
              duration: Math.round(d || 0),
            };
            fetch("/api/watch/progress", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(payload) }).catch(() => {});
          }
        }
        if (partyOpenRef.current && isHostRef.current && playingRef.current && socket && !applyingRemote.current && Math.abs(ct - lastAnchor.current) >= 3) {
          lastAnchor.current = ct;
          posthog.capture("watch_party_seek", { partyId, anchor_seconds: Math.round(ct), by: isHostRef.current ? "host" : "viewer" });
          socket.emit("party:anchor", { partyId, anchor: ct, isPlaying: true });
        }
      }, 350);
    }).catch(() => {
      if (!cancelled) {
        clearTimeout(readinessTimer);
        setReady(true);
        setPlayerError("YouTube's player could not load. Your connection or a content blocker may be blocking it.");
        posthog.capture("video_player_error", { video_id: video.youtubeId, error_code: "iframe_api_load_failed", source: "iframe_api" });
      }
    });
    return () => {
      cancelled = true; clearTimeout(readinessTimer); if (poll) clearInterval(poll);
      if (watchedRef.current >= 5 && meRef.current?.handle && navigator.sendBeacon) {
        try {
          const p = playerRef.current;
          const pos = p?.getCurrentTime ? Math.round(p.getCurrentTime()) : 0;
          const d = p?.getDuration ? Math.round(p.getDuration()) : 0;
          navigator.sendBeacon("/api/watch/progress", new Blob([JSON.stringify({ seconds: Math.round(watchedRef.current), video: { slug: video.slug, title: video.title, thumbnail: video.thumbnail }, position: pos, duration: d })], { type: "application/json" }));
        } catch {}
      }
      watchedRef.current = 0;
      const p = playerRef.current; try { p && p.destroy && p.destroy(); } catch {} playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.youtubeId, playerAttempt]);

  function emitAnchor(isPlaying) {
    const p = playerRef.current; if (!partyOpenRef.current || !isHostRef.current || !p || !socket || applyingRemote.current) return;
    const ct = p.getCurrentTime ? p.getCurrentTime() : 0; lastAnchor.current = ct;
    socket.emit("party:anchor", { partyId, anchor: ct, isPlaying });
  }

  useEffect(() => {
    if (!partyOpen) return;
    if (!socket) { setConnected(false); return; }
    const isGuest = !me?.handle;
    if (isGuest && !guestName) { setConnected(false); return; } // waiting for a nickname
    setConnected(true);
    // (watching-presence is broadcast by its own effect above)
    if (!isGuest) socket.emit("presence:hello", { handle: me.handle, name: myName });
    socket.emit("video:join", partyId);
    socket.emit("chat:room", partyId);

    const onSync = ({ anchor, isPlaying }) => {
      const p = playerRef.current; if (!p || !p.seekTo) return;
      partySyncRef.current = { anchor: Math.max(0, Number(anchor) || 0), isPlaying: Boolean(isPlaying) };
      applyingRemote.current = true;
      try {
        const cur = p.getCurrentTime ? p.getCurrentTime() : 0;
        if (Math.abs(cur - anchor) > 1.5) p.seekTo(anchor, true);
        if (isPlaying) p.playVideo && p.playVideo(); else p.pauseVideo && p.pauseVideo();
      } catch {}
      setTimeout(() => { applyingRemote.current = false; }, 600);
      if (Date.now() - lastSyncTs.current > 10000) {
        lastSyncTs.current = Date.now();
        posthog.capture("watch_party_sync", { partyId, isHost: Boolean(isHost), anchor_seconds: Math.round(anchor || 0), isPlaying: Boolean(isPlaying) });
      }
    };
    const onMembers = (n) => setMembers(typeof n === "number" ? n : 1);
    const onRoster = ({ hostHandle: host, members: rows }) => {
      const count = Array.isArray(rows) ? rows.length : 1;
      setHostHandle(host || "");
      setRoster(Array.isArray(rows) ? rows : []);
      setMembers(count);
      if (count > 1 && count > lastRosterCount.current && !inviteAcceptedFired.current) {
        inviteAcceptedFired.current = true;
        posthog.capture("watch_party_invite_accepted", { partyId, participants: count });
      }
      lastRosterCount.current = count;
    };
    const onKicked = ({ partyId: kickedParty, by }) => {
      if (kickedParty === partyId) {
        const duration = joinTs.current ? Math.round((Date.now() - joinTs.current) / 1000) : 0;
        posthog.capture("watch_party_left", { partyId, duration_seconds: duration, participants: members, isHost: Boolean(isHost) });
        joinTs.current = null;
        fetch("/api/party/kicked", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ by, partyUrl: window.location.href }) }).catch(() => {});
        setCopyNote("You were removed from this watch party.");
        setPartyOpen(false);
        endPartySession();
      }
    };
    const onChat = (line) => setChat((c) => (line?.id && c.some((x) => x.id === line.id) ? c : [...c, line]));
    const onReaction = ({ videoSlug, reaction }) => {
      if (videoSlug !== partyId) return;
      if (reaction?.authorName && reaction.authorName === myName) return;
      setPins((p) => [...p, { id: "live" + Date.now() + Math.random(), t: reaction.t || 0, emoji: reaction.emoji || "📍", note: reaction.note || "", who: reaction.authorName || "friend" }]);
    };
    // The party can move to a different video than the page was opened on.
    const onVideo = ({ video: v }) => {
      if (!v?.youtubeId || v.youtubeId === currentIdRef.current) return;
      currentIdRef.current = v.youtubeId;
      setNowPlaying(v);
      applyingRemote.current = true;
      try { playerRef.current?.loadVideoById?.(v.youtubeId); } catch {}
      setTimeout(() => { applyingRemote.current = false; }, 600);
    };
    const onQueue = ({ queue: q }) => setQueue(Array.isArray(q) ? q : []);
    const onSuggestions = ({ suggestions: s }) => setSuggestions(Array.isArray(s) ? s : []);
    const onFull = ({ cap: partyCap }) => { setConnected(false); setCopyNote(`This party is full (${partyCap || 30} people). Try again when someone leaves.`); };
    const onJoinDenied = ({ reason }) => { setConnected(false); setCopyNote(reason || "This party is no longer available."); setPartyOpen(false); endPartySession(); };
    socket.on("party:sync", onSync);
    socket.on("party:suggestions", onSuggestions);
    socket.on("party:full", onFull);
    socket.on("party:join-denied", onJoinDenied);
    socket.on("party:members", onMembers);
    socket.on("party:roster", onRoster);
    socket.on("party:kicked", onKicked);
    socket.on("chat:message", onChat);
    socket.on("reaction:new", onReaction);
    socket.on("party:video", onVideo);
    socket.on("party:queue", onQueue);
    socket.emit("party:join", {
      partyId,
      user: { handle: me?.handle, name: myName },
      guestName: isGuest ? guestName : undefined,
      visibility: isPublicRef.current ? "public" : "private",
      video: { slug: video.slug, title: video.title, thumbnail: video.thumbnail, youtubeId: video.youtubeId },
    });
    return () => { socket.emit("party:leave", partyId); socket.off("party:sync", onSync); socket.off("party:members", onMembers); socket.off("party:roster", onRoster); socket.off("party:kicked", onKicked); socket.off("chat:message", onChat); socket.off("reaction:new", onReaction); socket.off("party:video", onVideo); socket.off("party:queue", onQueue); socket.off("party:suggestions", onSuggestions); socket.off("party:full", onFull); socket.off("party:join-denied", onJoinDenied); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, partyId, me, partyOpen, guestName]);

  const seekTo = (sec) => {
    if (partyOpen && !isHost) return;
    const p = playerRef.current;
    if (p && p.seekTo) { p.seekTo(sec, true); p.playVideo && p.playVideo(); }
  };
  const dropPin = async (emoji) => {
    const p = playerRef.current; const at = p && p.getCurrentTime ? p.getCurrentTime() : t;
    const note = noteDraft.trim().slice(0, 140);
    setPicker(false);
    setNoteDraft("");
    setPins((prev) => [...prev, { id: "me" + Date.now(), t: at, emoji, note, who: myName }]);
    if (partyOpen && socket) socket.emit("reaction:add", { videoSlug: partyId, reaction: { t: at, emoji, note, authorName: myName } });
    posthog.capture("reaction_added", {
      partyId,
      emoji,
      timestamp_seconds: Math.round(at),
      in_watch_party: partyOpen,
      type: "party"
    });
    try { await fetch("/api/reactions", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ slug: partyId, t: at, emoji, note }) }); } catch {}
  };
  const sendChat = () => {
    if (!partyOpen || !draft.trim()) return;
    const line = { id: "c" + Date.now() + Math.random(), who: myName, body: draft.trim() };
    setChat((c) => [...c, line]);
    if (socket) socket.emit("chat:message", { room: partyId, line });
    posthog.capture("message_sent", { partyId, type: "party", length: draft.trim().length });
    setDraft("");
  };
  const toggleSubscribe = async () => {
    if (!me) { window.location.href = "/login"; return; }
    if (!video.channelId) return;
    const d = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ channelId: video.channelId, channelTitle: video.channelName, channelAvatar: video.channelAvatar, subscriberCount: video.channelSubscriberCount }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) setSubscribed(!!d.subscribed);
  };
  const addToPlaylist = async (playlist) => {
    const d = await fetch("/api/playlists/" + playlist._id, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "add-video", youtubeId: video.youtubeId, title: video.title, thumbnail: video.thumbnail }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) {
      posthog.capture("video_saved", { videoId: video.youtubeId, playlistId: playlist._id });
      setPlaylists((rows) => rows.map((p) => p._id === playlist._id ? d.playlist : p));
      setPlaylistOpen(false);
    }
  };
  const copyPartyLink = async () => {
    const url = partyUrl();
    try { await navigator.clipboard.writeText(url); setCopyNote("Party link copied."); }
    catch { setCopyNote(url); }
    posthog.capture("watch_party_invite_sent", { partyId, method: "link", isPublic: isPublicRef.current });
    setTimeout(() => setCopyNote(""), 2500);
  };
  const partyUrl = () => `${window.location.origin}/watch/${video.slug}?party=${encodeURIComponent(partyId)}`;
  const canStartParty = async () => {
    if (playerError) return false;
    if (!socket) {
      setCopyNote("Live watch parties are temporarily unavailable. You can still watch this video.");
      return false;
    }
    setPartyCreating(true);
    try {
      const response = await fetch(`/api/videos/embeddability?videoId=${encodeURIComponent(video.youtubeId)}`, { credentials: "same-origin" });
      const result = await response.json().catch(() => ({}));
      if (result.available && !result.embeddable) {
        setPlayerError("This video cannot be embedded, so a watch party cannot be started. Open it on YouTube instead.");
        return false;
      }
    } catch {
      // If the optional API check is unavailable, YouTube player errors still
      // stop the party and explain why it cannot be played here.
    } finally {
      setPartyCreating(false);
    }
    return true;
  };
  const beginParty = (source = "watch_page") => {
    if (partyOpen) return;
    joinTs.current = Date.now();
    setPartyTab("people");
    setPartyPanelOpen(true);
    setPartyOpen(true);
    setShowInvitePrompt(true);
    posthog.capture("watch_party_created", { partyId, isPublic, participantCount: 1, source, authenticated: Boolean(me?.handle), device: getDevice() });
    if (me?.handle) fetch("/api/watch/progress", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ event: "party-hosted" }) }).catch(() => {});
  };
  const startPartyFromVideo = async () => {
    if (partyCreating || !(await canStartParty())) return;
    beginParty("watch_page");
  };
  const sendInvite = async (threadId) => {
    const d = await fetch("/api/messages/" + threadId, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ body: `Join my watch party: ${partyUrl()}` }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok && d.line && socket) socket.emit("dm:message", { thread: threadId, line: d.line, memberHandles: d.memberHandles || [] });
    if (d.ok) posthog.capture("watch_party_invite_sent", { partyId, method: "dm", isPublic: isPublicRef.current });
    setCopyNote(d.ok ? "Invite sent." : d.error || "Could not send invite.");
    setTimeout(() => setCopyNote(""), 2500);
  };
  const sendInviteToHandle = async () => {
    const handle = inviteHandle.trim().toLowerCase().replace(/^@/, "");
    if (!handle) return;
    const created = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ kind: "dm", toHandle: handle }) }).then((r) => r.json()).catch(() => ({}));
    if (!created.ok) { setCopyNote(created.error || "Could not start a DM."); return; }
    setInviteHandle("");
    await sendInvite(created.id);
  };
  const leaveParty = () => {
    const duration = joinTs.current ? Math.round((Date.now() - joinTs.current) / 1000) : 0;
    posthog.capture("watch_party_left", { partyId, duration_seconds: duration, participants: members, isHost: Boolean(isHost) });
    joinTs.current = null;
    socket?.emit("party:leave", { partyId, abandonHost: isHost });
    setPartyOpen(false);
    endPartySession();
  };
  const assignHost = (handle) => {
    posthog.capture("watch_party_host_changed", { partyId, newHost: handle, byPreviousHost: Boolean(isHost) });
    socket?.emit("party:host", { partyId, handle });
  };
  const kickMember = (handle) => socket?.emit("party:kick", { partyId, handle });
  const isHost = Boolean(me?.handle && me.handle === hostHandle);
  useEffect(() => { isHostRef.current = isHost; }, [isHost]);
  // Other pages (e.g. search) check this flag to offer "add to party playlist".
  useEffect(() => {
    try {
      if (partyOpen && isHost) sessionStorage.setItem("youtoo-party-host", partyId);
      else if (sessionStorage.getItem("youtoo-party-host") === partyId) sessionStorage.removeItem("youtoo-party-host");
    } catch {}
  }, [isHost, partyOpen, partyId]);

  // Hosts queue directly; everyone else suggests (host approves).
  const submitVideo = (v) => {
    const event = isHost ? "party:queue-add" : "party:suggest";
    socket?.emit(event, { partyId, video: { youtubeId: v.youtubeId, slug: v.slug || v.youtubeId, title: v.title, thumbnail: v.thumbnail } });
    if (!isHost) { setCopyNote("Suggested — the host decides."); setTimeout(() => setCopyNote(""), 2500); }
  };
  // Add by pasted link OR by search: a YouTube link/id submits directly,
  // anything else searches and shows pick-to-add results.
  const addToQueue = async () => {
    const input = queueDraft.trim();
    if (!input) return;
    const id = parseYouTubeId(input);
    if (id) {
      setQueueDraft("");
      setQueueResults([]);
      // Best-effort metadata (works when the YouTube API key is set); the id
      // alone is enough to play.
      let meta = { title: "YouTube video", thumbnail: ytThumb(id), slug: id };
      try {
        const d = await fetch("/api/videos?slug=" + encodeURIComponent(id), { credentials: "same-origin" }).then((r) => r.json());
        if (d?.video?.title) meta = { title: d.video.title, thumbnail: d.video.thumbnail || ytThumb(id), slug: d.video.slug || id };
      } catch {}
      submitVideo({ youtubeId: id, ...meta });
      return;
    }
    setQueueSearching(true);
    try {
      const d = await fetch("/api/youtube?type=video&q=" + encodeURIComponent(input), { credentials: "same-origin" }).then((r) => r.json());
      if (d?.videos?.length) setQueueResults(d.videos.slice(0, 6));
      else { setQueueResults([]); setCopyNote(d?.missingKey ? "Search needs a YouTube API key — paste a link instead." : "Nothing found — try different words."); setTimeout(() => setCopyNote(""), 3000); }
    } catch {
      setQueueResults([]);
    } finally {
      setQueueSearching(false);
    }
  };
  const queueResult = (v) => {
    submitVideo(v);
    setQueueResults((rows) => rows.filter((x) => x.youtubeId !== v.youtubeId));
  };
  const resolveSuggestion = (s, accept) => socket?.emit("party:suggest-resolve", { partyId, id: s.id, accept });
  const moveQueued = (item, dir) => socket?.emit("party:queue-move", { partyId, id: item.id, dir });
  const playQueued = (item) => socket?.emit("party:play", { partyId, id: item.id });
  const removeQueued = (item) => socket?.emit("party:queue-remove", { partyId, id: item.id });

  const pct = dur ? Math.min(100, (t / dur) * 100) : 0;
  const channelHref = video.channelId ? `/channel/${video.channelId}` : "#";
  const guestJoinRequired = Boolean(sharedParty && authChecked && !me?.handle && !guestName);
  const joinAsGuest = () => {
    const name = guestDraft.trim().slice(0, 30);
    if (name) setGuestName(name);
  };

  return (
      <WebcamStageProvider socket={socket} partyId={partyId} connected={connected} isEmbed={isEmbed}>
      {showInvitePrompt && partyOpen && !sharedParty && <div className="fixed inset-0 z-[75] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="party-invite-title">
        <div className="w-full max-w-md rounded-2xl p-5 shadow-2xl" style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}>
          <div className="font-mono text-[10px] uppercase tracking-widest" style={{ color: "var(--brand)" }}>Your room is live</div>
          <h2 id="party-invite-title" className="mt-2 font-display text-2xl font-bold">Bring someone along</h2>
          <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>Share the invite now, or skip and invite people from the Members tab later.</p>
          <button onClick={copyPartyLink} className="btn-brand mt-5 w-full rounded-xl px-4 py-3 text-sm font-bold">Copy party invite link</button>
          {me?.handle && <form className="mt-3 flex gap-2" onSubmit={async (event) => { event.preventDefault(); await sendInviteToHandle(); }}>
            <label className="field-label flex-1">Friend handle<input value={inviteHandle} onChange={(event) => setInviteHandle(event.target.value)} maxLength={41} placeholder="Invite by @handle" className="field min-w-0" /></label>
            <button type="submit" disabled={!inviteHandle.trim()} className="rounded-xl px-4 text-xs font-bold disabled:opacity-50" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Send DM</button>
          </form>}
          {copyNote && <p role="status" className="mt-3 break-all text-xs" style={{ color: "var(--brand)" }}>{copyNote}</p>}
          <button onClick={() => setShowInvitePrompt(false)} className="mt-4 w-full rounded-xl px-4 py-2 text-sm font-semibold" style={{ color: "var(--muted)" }}>Not now</button>
        </div>
      </div>}
      {guestJoinRequired && <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="guest-join-title">
        <div className="w-full max-w-md rounded-2xl p-5 shadow-2xl" style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}>
          <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: "var(--brand)" }}>Public watch party</span>
          <h2 id="guest-join-title" className="mt-2 font-display text-2xl font-bold">Join with a nickname</h2>
          <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>No account needed. You can watch and chat, but only the signed-in host can manage this party.</p>
          <div className="mt-5 flex items-end gap-2"><label className="field-label flex-1">Nickname<input value={guestDraft} onChange={(e) => setGuestDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && joinAsGuest()} maxLength={30} placeholder="Your name" className="field" autoFocus /></label><button onClick={joinAsGuest} disabled={!guestDraft.trim()} className="btn-brand rounded-xl px-4 text-sm disabled:opacity-50">Join</button></div>
          <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>Want a profile, friends, and saved history? <Link href="/login" style={{ color: "var(--brand)" }}>Sign in</Link>.</p>
        </div>
      </div>}
      {(realtimeStatus === "offline" || realtimeStatus === "reconnecting") && <div role="status" aria-live="polite" className="mb-4 rounded-xl px-4 py-3 text-sm" style={{ background: "var(--panel-2)", border: "1px solid var(--line-2)", color: "var(--muted)" }}>
        Live features are temporarily unavailable. Video playback still works; parties, chat, and presence will return when the realtime service reconnects.
      </div>}
      <div className={`grid gap-6 ${partyOpen && !theater ? (partyPanelOpen ? "lg:grid-cols-[minmax(0,1fr)_360px]" : "lg:grid-cols-[minmax(0,1fr)_52px]") : ""}`}>
        <div>
          <div className="relative overflow-hidden rounded-2xl bg-black" style={{ border: "1px solid var(--line-2)" }}>
            <div className="aspect-video w-full" style={{ filter: FILTERS[filter] }}><div ref={containerRef} className="h-full w-full" /></div>
            {playerError ? (
              <div className="absolute inset-0 grid place-items-center bg-black/80 p-5 text-center text-sm" style={{ color: "var(--muted)" }}>
                <div>
                  <p role="alert">{playerError}</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button onClick={() => { setPlayerError(""); setReady(false); setPlayerAttempt((attempt) => attempt + 1); }} className="btn-brand rounded-lg px-3 py-2 text-xs font-semibold">Try again</button>
                    <a className="rounded-lg px-3 py-2 text-xs font-semibold underline" href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}`} target="_blank" rel="noreferrer">Watch on YouTube</a>
                    {nextVideo?.slug && <Link href={`/watch/${encodeURIComponent(nextVideo.slug)}`} className="rounded-lg px-3 py-2 text-xs font-semibold underline">Play next: {nextVideo.title || "Next video"}</Link>}
                    <Link href="/search" prefetch={false} className="rounded-lg px-3 py-2 text-xs font-semibold underline">Find another video</Link>
                  </div>
                </div>
              </div>
            ) : !ready ? (
              <div className="absolute inset-0 grid place-items-center text-sm" style={{ color: "var(--muted)" }}>Loading player...</div>
            ) : autoplayBlocked ? (
              <div className="absolute inset-0 grid place-items-center bg-black/55">
                <button onClick={() => { try { playerRef.current?.unMute?.(); playerRef.current?.playVideo?.(); setAutoplayBlocked(false); } catch {} }} className="btn-brand rounded-xl px-5 py-3 text-sm font-semibold">Play video</button>
              </div>
            ) : null}
          </div>

          {partyOpen && <WebcamStrip />}

          <div className="card mt-3 p-3">
          <div className="mb-1 flex items-center gap-3 text-xs">
            <span className="rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>reactions</span>
            <span className="font-mono" style={{ color: "var(--muted)" }}>{clock(t)} / {clock(dur)}</span>
            <button onClick={toggleTheater} className="ml-auto rounded-full px-2.5 py-1 text-[11px]" style={{ border: "1px solid var(--line-2)", color: theater ? "var(--brand)" : "var(--muted)" }} title="Theater mode"><span className="inline-flex items-center gap-1"><RectangleHorizontal size={12} aria-hidden /> {theater ? "Theater on" : "Theater"}</span></button>
            <button onClick={() => setPicker((p) => !p)} className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>React here</button>
          </div>
          <div onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seekTo(((e.clientX - r.left) / r.width) * (dur || 0)); }} className="relative mt-2 h-2 cursor-pointer rounded-full" style={{ background: "var(--panel-3)" }}>
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%`, background: "var(--brand)" }} />
            <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${pct}%`, background: "#fff", border: "1px solid var(--brand)" }} />
            {pins.map((pin) => <div key={pin.id} className="group absolute -top-1 -translate-x-1/2" style={{ left: `${dur ? (pin.t / dur) * 100 : 0}%` }} onClick={(e) => { e.stopPropagation(); seekTo(pin.t); }} title={`${pin.who}: ${pin.note || "reacted"}`}><span className="block cursor-pointer text-sm leading-none">{pin.emoji}</span></div>)}
          </div>
          {picker && (
            <div className="mt-2 space-y-2 rounded-lg p-2" style={{ background: "var(--panel-3)" }}>
              <label className="field-label">Timeline reaction note (optional)<input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} maxLength={140} placeholder="A short note shown to your friends" className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none" style={{ background: "var(--panel-2)", border: "1px solid var(--line-2)", color: "var(--ink)" }} /></label>
              <div className="flex gap-1.5">{EMOJIS.map((e) => <button key={e} onClick={() => dropPin(e)} className="text-lg transition-transform hover:scale-125">{e}</button>)}</div>
            </div>
          )}
          {pins.some((pin) => pin.note) && (
            <div className="mt-2 space-y-1">
              {pins.filter((pin) => pin.note).slice(-3).map((pin) => (
                <button key={pin.id} onClick={() => seekTo(pin.t)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-[11px]" style={{ background: "var(--panel-3)" }}>
                  <span>{pin.emoji}</span>
                  <span className="min-w-0 flex-1 truncate" style={{ color: "var(--ink)" }}>{pin.note}</span>
                  <span className="shrink-0 font-mono text-[10px]" style={{ color: "var(--muted)" }}>{pin.who} · {clock(pin.t)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card mt-3 p-3">
          <div className="mb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>Video filter - yours only</div>
          <div className="flex flex-wrap gap-1.5">{Object.keys(FILTERS).map((f) => <button key={f} onClick={() => setFilter(f)} className="chip capitalize" data-active={filter === f ? "true" : "false"}>{f}</button>)}</div>
          <div className="mt-2 text-[11px]" style={{ color: "var(--muted)" }}>Captions, quality and speed live in the player's own menu. Each viewer sets their own.</div>
        </div>

        {!partyOpen && (
          <div className="card mt-3 flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <div className="font-display text-sm font-bold">Start a Watch Party</div>
              <p className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>Watch, chat and react together in real time.</p>
              {me?.handle && (
                <label className="mt-2 flex cursor-pointer items-center gap-1.5 text-xs" style={{ color: "var(--muted)" }}>
                  <input type="checkbox" checked={isPublic} onChange={(e) => { setIsPublic(e.target.checked); posthog.capture(e.target.checked ? "watch_party_public_enabled" : "watch_party_public_disabled", { partyId, isPublic: e.target.checked }); }} className="h-3.5 w-3.5 accent-[var(--brand)]" />
                  List publicly — anyone on YouToo can join
                </label>
              )}
            </div>
            <div className="flex items-center gap-3">
              {friendsOnline.length > 0 && (
                <span className="flex -space-x-2" title={`${friendsOnline.length} friend${friendsOnline.length === 1 ? "" : "s"} online now`}>
                  {friendsOnline.slice(0, 4).map((f) => (
                    f.avatar
                      ? <img key={f.handle} src={f.avatar} alt={f.name || f.handle} className="h-8 w-8 rounded-full object-cover" style={{ border: "2px solid var(--bg)" }} />
                      : <span key={f.handle} className="grid h-8 w-8 place-items-center rounded-full text-[11px] font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)", border: "2px solid var(--bg)" }}>{(f.name || f.handle).charAt(0).toUpperCase()}</span>
                  ))}
                  {friendsOnline.length > 4 && <span className="grid h-8 w-8 place-items-center rounded-full text-[10px] font-bold" style={{ background: "var(--brand)", color: "var(--brand-ink)", border: "2px solid var(--bg)" }}>+{friendsOnline.length - 4}</span>}
                </span>
              )}
          <button onClick={startPartyFromVideo} disabled={!ready || partyCreating || Boolean(playerError) || !socket} className="btn-brand shrink-0 rounded-xl px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"><span className="inline-flex items-center gap-2"><PartyPopper size={16} aria-hidden /> {partyCreating ? "Checking video…" : !socket && (realtimeStatus === "offline" || realtimeStatus === "reconnecting") ? "Live rooms offline" : !socket && realtimeStatus === "disabled" ? "Live rooms unavailable" : !socket ? "Connecting…" : "Start Party"}</span></button>
            </div>
          </div>
        )}

        <div className="mt-4">
          <h1 className="font-display text-xl font-bold leading-snug">{nowPlaying?.title || video.title}</h1>
          {friendsWatchingThis.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {friendsWatchingThis.slice(0, 3).map((f) => (
                <span key={f.handle} className="flex items-center gap-2 rounded-full py-1 pl-1.5 pr-2 text-[11px]" style={{ background: "var(--panel-2)", border: "1px solid var(--line-2)" }}>
                  <span className="presence-dot presence-watching" />
                  <Link href={`/u/${f.handle}`} className="font-semibold">{f.name || f.handle}</Link>
                  <span style={{ color: "var(--muted)" }}>is watching too</span>
                  <button onClick={() => wave(f)} disabled={waved[f.handle]} title={`Wave at ${f.name || f.handle}`} aria-label={`Wave at ${f.name || f.handle}`} className="inline-flex items-center rounded-full px-1.5 py-0.5 disabled:opacity-60" style={{ background: "var(--panel-3)" }}>
                    {waved[f.handle] ? <Check size={13} aria-hidden /> : <Hand size={13} aria-hidden />}
                  </button>
                </span>
              ))}
            </div>
          )}
          {partyOpen && roster.length > 0 && (
            <div className="mt-2 flex items-center gap-2.5">
              <span className="flex -space-x-2">
                {roster.slice(0, 5).map((m) => (
                  <span key={m.handle} title={m.name || m.handle} className="grid h-7 w-7 place-items-center rounded-full text-[10px] font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)", border: "2px solid var(--bg)" }}>
                    {(m.name || m.handle || "?").charAt(0).toUpperCase()}
                  </span>
                ))}
                {roster.length > 5 && (
                  <span className="grid h-7 w-7 place-items-center rounded-full text-[9px] font-bold" style={{ background: "var(--brand)", color: "var(--brand-ink)", border: "2px solid var(--bg)" }}>+{roster.length - 5}</span>
                )}
              </span>
              <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>
                {members} watching together{hostHandle ? <> · hosted by <span style={{ color: "var(--brand)" }}>@{hostHandle}</span></> : null}
              </span>
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Link href={channelHref}><Avatar src={video.channelAvatar} name={video.channelName} /></Link>
            <div className="min-w-0 flex-1"><Link href={channelHref} className="text-sm font-semibold">{video.channelName}</Link><div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{video.channelSubscriberCount ? `${fmtCount(video.channelSubscriberCount)} subscribers` : `${(video.views || 0).toLocaleString()} views`}</div></div>
            <div className="relative flex flex-wrap items-center gap-2">
              <span className="flex overflow-hidden rounded-full" style={{ border: "1px solid var(--line-2)" }}>
                <button onClick={() => rate("like")} className="px-3 py-1.5 text-xs font-semibold" style={{ color: rating.myRating === "like" ? "var(--brand)" : "var(--muted)" }} aria-label="Like this video">
                  <span className="inline-flex items-center gap-1.5"><ThumbsUp size={14} aria-hidden /> {rating.likes ? rating.likes.toLocaleString() : ""}</span>
                </button>
                <span aria-hidden style={{ width: 1, background: "var(--line-2)" }} />
                <button onClick={() => rate("dislike")} className="px-3 py-1.5 text-xs font-semibold" style={{ color: rating.myRating === "dislike" ? "var(--coral)" : "var(--muted)" }} aria-label="Dislike this video">
                  <span className="inline-flex items-center gap-1.5"><ThumbsDown size={14} aria-hidden /> {rating.dislikes ? rating.dislikes.toLocaleString() : ""}</span>
                </button>
              </span>
              <button onClick={shareVideo} className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }} aria-label="Share this video"><span className="inline-flex items-center gap-1.5"><Share2 size={13} aria-hidden /> Share</span></button>
              {me && <button onClick={() => setPlaylistOpen((v) => !v)} className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Add to playlist</button>}
              <button onClick={toggleSubscribe} className={subscribed ? "rounded-full px-3 py-1.5 text-xs font-semibold" : "btn-brand rounded-full px-3 py-1.5 text-xs font-semibold"} style={subscribed ? { border: "1px solid var(--line-2)", color: "var(--muted)" } : undefined}>{subscribed ? "Subscribed" : "Subscribe"}</button>
              {playlistOpen && <div className="absolute right-0 top-9 z-20 w-56 overflow-hidden rounded-xl p-2" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", boxShadow: "0 12px 40px rgba(0,0,0,.35)" }}>{playlists.length ? playlists.map((p) => <button key={p._id} onClick={() => addToPlaylist(p)} className="block w-full rounded-lg px-2 py-2 text-left text-xs hover:bg-white/5">{p.title}</button>) : <div className="px-2 py-2 text-xs" style={{ color: "var(--muted)" }}>Create a playlist from your profile first.</div>}</div>}
            </div>
          </div>
          <div className="mt-3 rounded-xl px-3.5 py-3" style={{ background: "var(--panel-2)" }}>
            <div className="font-mono text-[11px] font-semibold" style={{ color: "var(--ink)" }}>
              {(video.views || 0).toLocaleString()} views{video.publishedAt ? ` · ${timeAgo(video.publishedAt)}` : ""}
            </div>
            {video.description && (
              <>
                <p className={`mt-1.5 whitespace-pre-line text-sm leading-relaxed ${descOpen ? "" : "line-clamp-3"}`} style={{ color: "var(--muted)" }}>
                  <Description text={video.description} />
                </p>
                {video.description.length > 160 && (
                  <button onClick={() => setDescOpen((v) => !v)} className="mt-1 text-xs font-semibold" style={{ color: "var(--brand)" }}>
                    {descOpen ? "Show less" : "...more"}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {partyOpen && <aside className={`party-page-panel ${partyPanelOpen ? "is-open" : "is-minimized"}`} aria-label="Party panel">
        <div className="party-page-panel-header">
          {partyPanelOpen && <h2 className="font-display text-sm font-bold">Party Panel</h2>}
          <button onClick={togglePartyPanel} className="party-panel-toggle" aria-label={partyPanelOpen ? "Minimize party panel" : "Maximize party panel"} title={partyPanelOpen ? "Minimize panel" : "Maximize panel"}>
            {partyPanelOpen ? <PanelRightClose size={17} aria-hidden /> : <PanelRightOpen size={17} aria-hidden />}
          </button>
        </div>
        {partyPanelOpen && <>
        <div className="party-page-tabs" role="tablist" aria-label="Party panel tabs">
          {[{ key: "chat", label: "Party chat", Icon: MessageSquare }, { key: "playlist", label: "Party playlist", Icon: ListMusic }, { key: "people", label: "Party members", Icon: Users }].map(({ key, label, Icon }) => (
            <button key={key} role="tab" aria-selected={partyTab === key} onClick={() => setPartyTab(key)} className="party-page-tab" data-active={partyTab === key ? "true" : "false"} title={label}>
              <Icon size={16} aria-hidden />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="party-page-panel-content">
        {partyTab === "people" && <div className="card p-4">
          <div className="flex items-center justify-between">
            <button onClick={togglePeople} className="flex min-w-0 items-center gap-1.5" aria-expanded={peopleOpen} aria-label={peopleOpen ? "Collapse party members" : "Expand party members"}>
              <h2 className="font-display text-sm font-bold">Watch Party</h2>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 transition-transform" style={{ transform: peopleOpen ? "none" : "rotate(-90deg)" }} aria-hidden><path d="m6 9 6 6 6-6" /></svg>
            </button>
            <div className="flex items-center gap-2"><span className="font-mono text-[11px]" style={{ color: "var(--brand)" }}>{members}/{cap}</span><button onClick={leaveParty} className="rounded-full px-2 py-0.5 text-[11px]" style={{ border: "1px solid var(--line-2)", color: "var(--coral)" }}>Leave</button></div>
          </div>
          {peopleOpen && <>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--panel-3)" }}><div className="h-full rounded-full" style={{ width: `${(members / cap) * 100}%`, background: "var(--brand)" }} /></div>
          <p className="mt-3 text-[11px]" style={{ color: "var(--muted)" }}>Everyone watches together. Play, pause and seek stay in sync.</p>
          </>}
          {!me && !guestName && (
            <div className="mt-3 space-y-2 rounded-xl p-3" style={{ background: "var(--panel-3)" }}>
              <div className="text-xs font-semibold">Pick a nickname to join</div>
              <div className="flex gap-2">
                <label className="field-label flex-1">Nickname<input value={guestDraft} onChange={(e) => setGuestDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guestDraft.trim() && setGuestName(guestDraft.trim().slice(0, 30))} maxLength={30} placeholder="Your name" className="field text-sm" autoFocus /></label>
                <button onClick={() => guestDraft.trim() && setGuestName(guestDraft.trim().slice(0, 30))} className="btn-brand shrink-0 rounded-lg px-3 text-xs">Join</button>
              </div>
              <p className="text-[10px]" style={{ color: "var(--muted)" }}>
                No account needed to watch along. <Link href="/login" style={{ color: "var(--brand)" }}>Sign up</Link> to invite friends, chat everywhere and earn achievements.
              </p>
            </div>
          )}
          {peopleOpen && <>
          <div className="mt-3 space-y-1.5">
            <div className="text-[11px] font-semibold" style={{ color: "var(--muted)" }}>People in this party</div>
            {(roster.length ? roster : (me ? [{ handle: me.handle, name: myName }] : [])).map((member) => <div key={member.handle} className="flex items-center gap-2 rounded-lg px-2 py-1.5" style={{ background: "var(--panel-3)" }}><span className="grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold" style={{ background: "var(--panel-2)", color: "var(--brand)" }}>{(member.name || member.handle || "?").charAt(0).toUpperCase()}</span><span className="min-w-0 flex-1 truncate text-[11px]">{member.name || member.handle}{member.handle === hostHandle && <span className="ml-1" style={{ color: "var(--brand)" }}>host</span>}</span>{isHost && member.handle !== me?.handle && <span className="flex gap-1"><button onClick={() => assignHost(member.handle)} className="text-[10px]" style={{ color: "var(--brand)" }}>Host</button><button onClick={() => kickMember(member.handle)} className="text-[10px]" style={{ color: "var(--coral)" }}>Kick</button></span>}</div>)}
          </div>
          <button onClick={copyPartyLink} className="mt-3 w-full rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Invite friends</button>
          {me?.handle && <div className="mt-2 flex items-end gap-2"><label className="field-label flex-1">Friend handle<input value={inviteHandle} onChange={(e) => setInviteHandle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendInviteToHandle()} placeholder="Invite by @handle" className="field min-w-0" /></label><button onClick={sendInviteToHandle} className="btn-brand rounded-lg px-3 text-xs">Send DM</button></div>}
          {convos.length > 0 && <div className="mt-2 space-y-1">{convos.slice(0, 4).map((c) => <button key={c.id} onClick={() => sendInvite(c.id)} className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-[11px]" style={{ background: "var(--panel-3)", color: "var(--ink)" }}>Send to {c.title}</button>)}</div>}
          </>}
          {copyNote && <div className="mt-2 break-all text-[10px]" style={{ color: "var(--brand)" }}>{copyNote}</div>}
          <div className="mt-2 font-mono text-[10px]" style={{ color: connected ? "var(--brand)" : "var(--muted)" }}>{connected ? "live sync connected" : realtimeStatus === "offline" || realtimeStatus === "reconnecting" ? "realtime service unavailable — reconnecting" : realtimeStatus === "disabled" ? "realtime service is not configured" : "connecting to realtime service…"}</div>
        </div>}

        {partyTab === "playlist" && <div className="card p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold" style={{ color: "var(--muted)" }}>Party playlist</h3>
            <span className="font-mono text-[10px]" style={{ color: "var(--muted-2)" }}>{queue.length ? `${queue.length} queued` : "auto-plays next"}</span>
          </div>
          {connected && (
            <div className="mt-2 flex gap-2">
              <label className="field-label flex-1">{isHost ? "Add a video to the playlist" : "Suggest a video"}<input value={queueDraft} onChange={(e) => setQueueDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addToQueue()} placeholder={isHost ? "Search or paste a YouTube link" : "Suggest a video (host approves)"} className="field min-w-0 text-xs" /></label>
              <button onClick={addToQueue} disabled={queueSearching} className="btn-brand shrink-0 rounded-lg px-3 text-xs disabled:opacity-50">{queueSearching ? "…" : isHost ? "Add" : "Suggest"}</button>
            </div>
          )}
          {connected && queueResults.length > 0 && (
            <div className="mt-2 space-y-1.5 rounded-lg p-2" style={{ background: "var(--panel-3)" }}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold" style={{ color: "var(--muted)" }}>Search results</span>
                <button onClick={() => setQueueResults([])} className="text-[10px]" style={{ color: "var(--muted)" }} aria-label="Close search results">✕</button>
              </div>
              {queueResults.map((v) => (
                <div key={v.youtubeId} className="flex items-center gap-2">
                  {v.thumbnail ? <img src={v.thumbnail} alt="" className="h-8 w-14 shrink-0 rounded object-cover" /> : <span className="grid h-8 w-14 shrink-0 place-items-center rounded" style={{ background: "var(--panel-2)", color: "var(--muted)" }}><Play size={12} aria-hidden /></span>}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-semibold">{v.title}</div>
                    <div className="truncate font-mono text-[9px]" style={{ color: "var(--muted-2)" }}>{v.channelName}</div>
                  </div>
                  <button onClick={() => queueResult(v)} className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>{isHost ? "+ Queue" : "+ Suggest"}</button>
                </div>
              ))}
            </div>
          )}
          {nowPlaying?.title && <div className="mt-2 flex items-center gap-1.5 text-[11px]" style={{ color: "var(--brand)" }}><Play size={11} className="shrink-0" aria-hidden /><span className="min-w-0 truncate">{nowPlaying.title}</span></div>}
          <div className="mt-2 space-y-1.5">
            {queue.length === 0 && <div className="text-[11px]" style={{ color: "var(--muted-2)" }}>{isHost ? "Queue videos and the party rolls on automatically." : "The host hasn't queued anything yet — suggest something!"}</div>}
            {queue.map((q, i) => (
              <div key={q.id} className="flex items-center gap-2 rounded-lg p-1.5" style={{ background: "var(--panel-3)" }}>
                {isHost && (
                  <span className="flex shrink-0 flex-col">
                    <button onClick={() => moveQueued(q, -1)} disabled={i === 0} className="text-[9px] leading-3 disabled:opacity-25" style={{ color: "var(--muted)" }} aria-label="Move up"><ChevronUp size={11} aria-hidden /></button>
                    <button onClick={() => moveQueued(q, 1)} disabled={i === queue.length - 1} className="text-[9px] leading-3 disabled:opacity-25" style={{ color: "var(--muted)" }} aria-label="Move down"><ChevronDown size={11} aria-hidden /></button>
                  </span>
                )}
                {q.thumbnail ? <img src={q.thumbnail} alt="" className="h-8 w-14 shrink-0 rounded object-cover" /> : <span className="grid h-8 w-14 shrink-0 place-items-center rounded" style={{ background: "var(--panel-2)", color: "var(--muted)" }}><Play size={12} aria-hidden /></span>}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-semibold">{i + 1}. {q.title || "YouTube video"}</div>
                  {q.addedBy && <div className="truncate font-mono text-[9px]" style={{ color: "var(--muted-2)" }}>added by {q.addedBy}</div>}
                </div>
                {isHost && (
                  <span className="flex shrink-0 gap-1.5">
                    <button onClick={() => playQueued(q)} className="text-[10px]" style={{ color: "var(--brand)" }} aria-label={`Play ${q.title || "video"} now`}>Play</button>
                    <button onClick={() => removeQueued(q)} className="text-[10px]" style={{ color: "var(--coral)" }} aria-label={`Remove ${q.title || "video"} from queue`}>✕</button>
                  </span>
                )}
              </div>
            ))}
          </div>
          {suggestions.length > 0 && (
            <div className="mt-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: "var(--amber, #FFC94A)" }}>Suggestions {isHost ? "— your call" : ""}</div>
              <div className="mt-1.5 space-y-1.5">
                {suggestions.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 rounded-lg p-1.5" style={{ background: "var(--panel-3)", border: "1px dashed var(--line-2)" }}>
                    {s.thumbnail ? <img src={s.thumbnail} alt="" className="h-8 w-14 shrink-0 rounded object-cover" /> : <span className="grid h-8 w-14 shrink-0 place-items-center rounded" style={{ background: "var(--panel-2)", color: "var(--muted)" }}><Play size={12} aria-hidden /></span>}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] font-semibold">{s.title || "YouTube video"}</div>
                      <div className="truncate font-mono text-[9px]" style={{ color: "var(--muted-2)" }}>suggested by {s.by}</div>
                    </div>
                    {isHost ? (
                      <span className="flex shrink-0 gap-1.5">
                        <button onClick={() => resolveSuggestion(s, true)} className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>Accept</button>
                        <button onClick={() => resolveSuggestion(s, false)} className="text-[10px]" style={{ color: "var(--coral)" }} aria-label={`Dismiss suggestion ${s.title || ""}`}>✕</button>
                      </span>
                    ) : (
                      <span className="shrink-0 font-mono text-[9px]" style={{ color: "var(--muted-2)" }}>pending</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>}

        {partyTab === "chat" && <div className="card flex h-80 flex-col p-4">
          <h3 className="mb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>Party chat</h3>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {chat.length === 0 && <div className="text-[11px]" style={{ color: "var(--muted-2)" }}>Say hi to the party...</div>}
            {chat.map((c, i) => <div key={c.id || i} className="text-sm"><span className="font-semibold" style={{ color: c.who === myName ? "var(--brand)" : "var(--ink)" }}>{c.who}</span> <span style={{ color: "var(--muted)" }}>{c.body}</span></div>)}
          </div>
          <div className="mt-2 flex gap-2">
            <label className="field-label flex-1">Party message<input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder="Message the party..." className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)" }} /></label>
            <button onClick={sendChat} className="btn-brand rounded-lg px-3 text-sm">Send</button>
          </div>
          <p className="mt-2 text-[10px]" style={{ color: "var(--muted-2)" }}>Party chat is live-only and isn&apos;t saved.</p>
        </div>}
        </div>
        </>}
      </aside>}
    </div>
  </WebcamStageProvider>
  );
}
