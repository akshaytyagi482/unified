"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Clapperboard, Heart, Info, MessageCircle, Music2, PartyPopper, Play, Radio, Send, Users } from "lucide-react";

const VIDEO_ID = "B9synWjqBn8"; // Travis Scott: FE!N (official YouTube video)
let youtubeApiPromise;

function loadYouTubeApi() {
  if (typeof window === "undefined") return Promise.reject(new Error("YouTube player is only available in a browser."));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === "function") previousReady();
      resolve(window.YT);
    };
    let script = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!script) {
      script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = () => {
        youtubeApiPromise = null;
        reject(new Error("YouTube player API failed to load."));
      };
      document.head.appendChild(script);
    }
  });
  return youtubeApiPromise;
}

const FRIENDS = [
  { name: "Maya", handle: "mayamakes", color: "#b96bff", note: "sent a 🔥" },
  { name: "Leo", handle: "leomar", color: "#3ccab1", note: "is watching" },
  { name: "Sam", handle: "sam.wav", color: "#ff8e72", note: "sent a 💯" },
  { name: "Nina", handle: "ninacreates", color: "#6f9dff", note: "is watching" },
];
const START_MESSAGES = [
  { name: "Maya", text: "okay this goes SO hard 🔥", at: "now", color: "#b96bff" },
  { name: "Leo", text: "the beat drop in 3…", at: "now", color: "#3ccab1" },
  { name: "Sam", text: "rewind that part after this", at: "now", color: "#ff8e72" },
];
const ARRIVALS = [
  { name: "Nina", text: "is watching along", color: "#6f9dff" },
  { name: "Maya", text: "sent 🔥 to the moment", color: "#b96bff" },
  { name: "Leo", text: "added a song to the queue", color: "#3ccab1" },
  { name: "Sam", text: "sent 💯 to the moment", color: "#ff8e72" },
];

export default function DemoRoom() {
  const [messages, setMessages] = useState(START_MESSAGES);
  const [draft, setDraft] = useState("");
  const [typingName, setTypingName] = useState("");
  const [reaction, setReaction] = useState(null);
  const [tab, setTab] = useState("chat");
  const watchers = FRIENDS.length;
  const [videoState, setVideoState] = useState("loading");
  const chatRef = useRef(null);
  const arrivalRef = useRef(0);
  const videoFrameRef = useRef(null);
  const playerRef = useRef(null);
  const arrivalTimeoutRef = useRef(null);
  const reactionTimeoutRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const arrival = ARRIVALS[arrivalRef.current++ % ARRIVALS.length];
      setTypingName(arrival.name);
      arrivalTimeoutRef.current = window.setTimeout(() => {
        setTypingName("");
        setMessages((current) => [...current.slice(-18), { ...arrival, at: "now", system: true }]);
        if (arrival.text.includes("🔥")) popReaction("🔥");
        if (arrival.text.includes("💯")) popReaction("💯");
      }, 1200);
    }, 8500);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(arrivalTimeoutRef.current);
      window.clearTimeout(reactionTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      if (!cancelled) setVideoState((state) => state === "loading" ? "slow" : state);
    }, 10000);

    loadYouTubeApi().then((YT) => {
      const iframe = videoFrameRef.current;
      if (cancelled || !iframe) return;
      const playerParams = new URLSearchParams({
        autoplay: "1",
        mute: "1",
        playsinline: "1",
        controls: "1",
        rel: "0",
        enablejsapi: "1",
        origin: window.location.origin,
      });
      iframe.src = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?${playerParams}`;
      playerRef.current = new YT.Player(iframe, {
        events: {
          onReady: (event) => {
            event.target.mute();
            event.target.playVideo();
          },
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.PLAYING) setVideoState("ready");
          },
          onAutoplayBlocked: () => setVideoState("slow"),
          onError: () => setVideoState("error"),
        },
      });
    }).catch(() => {
      if (!cancelled) setVideoState("error");
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
  }, []);

  function popReaction(emoji) {
    setReaction({ emoji, id: Date.now() + Math.random() });
    window.clearTimeout(reactionTimeoutRef.current);
    reactionTimeoutRef.current = window.setTimeout(() => setReaction(null), 1500);
  }

  function handleTabKeyDown(event, currentTab) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = ["chat", "people", "queue"];
    const currentIndex = tabs.indexOf(currentTab);
    const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (currentIndex + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    const nextTab = tabs[nextIndex];
    setTab(nextTab);
    document.getElementById(`demo-tab-${nextTab}`)?.focus();
  }

  function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => [...current.slice(-18), { name: "You", text, at: "now", color: "var(--brand)", self: true }]);
    setDraft("");
  }

  return (
    <div className="demo-room-page">
      <div className="demo-room-topline">
        <Link href="/welcome" className="demo-back"><ArrowLeft size={15} /> Back to tour</Link>
        <div className="demo-is-demo"><span /> Interactive demo room <span className="demo-demo-tag">DEMO</span></div>
        <Link href="/login" className="demo-account-link">Sign in or create an account <ArrowUpRight size={14} /></Link>
      </div>

      <div className="demo-room-heading">
        <div><div className="demo-eyebrow"><Users size={14} /> THE YOU TOO EXPERIENCE</div><h1>It&apos;s better when everyone&apos;s here.</h1><p>Look around, try the chat and reactions. This room is a demo. Nothing is posted to a real account.</p></div>
        <div className="demo-watchers"><div className="demo-avatar-stack">{FRIENDS.slice(0, Math.min(watchers, 4)).map((friend) => <span key={friend.handle} style={{ background: friend.color }}>{friend.name[0]}</span>)}</div><div><strong>{watchers} friends</strong><small>watching together <i /></small></div></div>
      </div>

      <div className="demo-room-layout">
        <main className="demo-room-main">
          <div className="demo-video-frame">
            <iframe className="demo-video-player" ref={videoFrameRef} src="about:blank" title="Travis Scott: FE!N demo-room video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            {(videoState === "loading" || videoState === "slow" || videoState === "error") && <div className="demo-video-status" role="status"><strong>{videoState === "loading" ? "Loading the video…" : videoState === "slow" ? "YouTube has not started playback yet. Try the player’s play button." : "The embedded video could not load."}</strong><a href={`https://www.youtube.com/watch?v=${VIDEO_ID}`} target="_blank" rel="noopener noreferrer">{videoState === "loading" ? "Open it on YouTube" : "Watch on YouTube"} <ArrowUpRight size={13} /></a></div>}
            {reaction && <div key={reaction.id} className="demo-floating-reaction" aria-live="polite">{reaction.emoji}</div>}
            <div className="demo-video-label"><span><Radio size={12} /> WATCH PARTY</span><span>Synced together</span></div>
          </div>
          <div className="demo-now-playing">
            <div className="demo-track-icon"><Music2 size={20} /></div>
            <div className="demo-track-copy"><strong>FE!N (feat. Playboi Carti)</strong><span>Travis Scott · UTOPIA</span></div>
            <div className="demo-track-status"><span /> DEMO IS ACTIVE</div>
          </div>
          <a className="demo-video-link" href={`https://www.youtube.com/watch?v=${VIDEO_ID}`} target="_blank" rel="noopener noreferrer">Video not playing? Open it on YouTube <ArrowUpRight size={12} /></a>

          <div className="demo-reaction-row" role="group" aria-label="Send a demo reaction">
            <span>React to the moment</span>
            {["🔥", "😍", "😂", "👏", "💯", "👀"].map((emoji) => <button key={emoji} onClick={() => popReaction(emoji)} aria-label={`React ${emoji}`}>{emoji}</button>)}
          </div>

          <div className="demo-people-card">
            <div className="demo-card-heading"><div><Users size={17} /><strong>Your people are here</strong></div><span>{watchers} watching</span></div>
            <div className="demo-friend-grid">{FRIENDS.slice(0, Math.min(watchers, FRIENDS.length)).map((friend) => <div key={friend.handle} className="demo-friend"><span className="demo-friend-avatar" style={{ background: friend.color }}>{friend.name[0]}</span><span><b>{friend.name}</b><small>{friend.note}</small></span><i /></div>)}</div>
          </div>

          <div className="demo-feature-strip"><div><MessageCircle size={16} /><span><b>In-the-moment chat</b><small>Talk without leaving the video</small></span></div><div><Heart size={16} /><span><b>Live reactions</b><small>React as you watch</small></span></div><div><Clapperboard size={16} /><span><b>Shared queue</b><small>Pick what your group watches next</small></span></div></div>
        </main>

        <aside className="demo-chat-panel">
          <div className="demo-chat-header"><div><div className="demo-room-name">FRIDAY NIGHT ROOM <span>PUBLIC DEMO</span></div><strong>Watch party chat</strong></div><div className="demo-online-count"><i /> {watchers}</div></div>
          <div className="demo-chat-tabs" role="tablist" aria-label="Demo room details">
            {["chat", "people", "queue"].map((id) => (
              <button
                key={id}
                id={`demo-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={tab === id}
                aria-controls={`demo-panel-${id}`}
                tabIndex={tab === id ? 0 : -1}
                className={tab === id ? "active" : ""}
                onClick={() => setTab(id)}
                onKeyDown={(event) => handleTabKeyDown(event, id)}
              >
                {id === "chat" ? "Chat" : id === "people" ? <>People <span>{watchers}</span></> : "Up next"}
              </button>
            ))}
          </div>
          {tab === "chat" && (
            <div className="demo-chat-tab-content" id="demo-panel-chat" role="tabpanel" aria-labelledby="demo-tab-chat" tabIndex={0}>
              <div className="demo-chat-messages" ref={chatRef} aria-live="polite">
                <div className="demo-chat-system"><span>✦</span> You entered the demo room</div>
                {messages.map((message, index) => message.system
                  ? <div key={`${message.name}-${index}`} className="demo-chat-system"><span>✦</span> <b style={{ color: message.color }}>{message.name}</b> {message.text}</div>
                  : <div key={`${message.name}-${index}`} className={`demo-chat-message ${message.self ? "self" : ""}`}><span className="demo-chat-avatar" style={{ background: message.color }}>{message.name[0]}</span><div><div className="demo-chat-meta"><b>{message.name}</b><time>{message.at}</time></div><p>{message.text}</p></div></div>)}
                {typingName && <div className="demo-typing"><span /> {typingName} is typing…</div>}
              </div>
              <div className="demo-chat-reactions">{["🔥", "😂", "💯", "👏"].map((emoji) => <button key={emoji} onClick={() => popReaction(emoji)}>{emoji}</button>)}</div>
              <form className="demo-chat-composer" onSubmit={sendMessage}>
                <input aria-label="Try sending a demo chat message" placeholder="Say something…" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={240} />
                <button aria-label="Send demo message" type="submit" disabled={!draft.trim()}><Send size={16} /></button>
              </form>
              <p className="demo-chat-note"><Check size={12} /> Demo messages stay in this browser session.</p>
            </div>
          )}
          {tab === "people" && (
            <div className="demo-tab-content" id="demo-panel-people" role="tabpanel" aria-labelledby="demo-tab-people" tabIndex={0}>
              <p className="demo-tab-intro">Your friends are watching this moment with you.</p>
              {FRIENDS.slice(0, Math.min(watchers, FRIENDS.length)).map((friend) => (
                <div key={friend.handle} className="demo-friend demo-friend-list">
                  <span className="demo-friend-avatar" style={{ background: friend.color }}>{friend.name[0]}</span>
                  <span><b>{friend.name}</b><small>@{friend.handle}</small></span><i />
                </div>
              ))}
              <div className="demo-simulation-note">These are example friends in the demo, not real YouToo users.</div>
            </div>
          )}
          {tab === "queue" && (
            <div className="demo-tab-content" id="demo-panel-queue" role="tabpanel" aria-labelledby="demo-tab-queue" tabIndex={0}>
              <p className="demo-tab-intro">Your group picks what plays next.</p>
              <div className="demo-queue-item"><span className="demo-queue-thumb">🎵</span><span><b>Night drive playlist</b><small>Added by Leo · Up next</small></span><span>1</span></div>
              <div className="demo-queue-item"><span className="demo-queue-thumb">🌌</span><span><b>After-hours visuals</b><small>Added by Maya · #2</small></span><span>2</span></div>
              <div className="demo-queue-hint">In a real party, everyone can suggest videos and the host keeps the queue moving.</div>
            </div>
          )}
          <div className="demo-chat-footer"><Users size={14} /><span>Friends can join on any device with one link.</span></div>
        </aside>
      </div>

      <section className="demo-next-steps"><div><div className="demo-eyebrow"><PartyPopper size={14} /> YOUR TURN</div><h2>That&apos;s the feeling. Bring your friends in.</h2><p>Start a real room, share the link, and watch together. Your friends can join with just a nickname.</p></div><div className="demo-next-actions"><Link href="/search?q=FE%21N" prefetch={false} className="btn-brand">Find a video &amp; start a party <Play size={15} /></Link><Link href="/communities" className="demo-secondary-link">See community discussions <ArrowUpRight size={14} /></Link></div></section>
      <p className="demo-disclaimer"><Info size={12} /> People, chat, reactions and viewer counts are simulated. The video is served by YouTube and may start muted or require a tap, depending on your browser.</p>
    </div>
  );
}
