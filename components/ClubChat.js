"use client";

import { useEffect, useRef, useState } from "react";
import { useRealtimeStatus, useSocket } from "@/lib/useSocket";
import posthog from "posthog-js";

/**
 * The club hangout — a live, ephemeral chat room per club over the realtime
 * server's comm:* channel (the concept's "large public group chat for fans").
 * History isn't persisted; it's a room you drop into, like party chat.
 */
export default function ClubChat({ slug, clubName, me }) {
  const socket = useSocket();
  const realtimeStatus = useRealtimeStatus();
  const [lines, setLines] = useState([]);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const scrollRef = useRef(null);
  const channel = "club_" + slug;
  const myName = me?.name || me?.handle || "";

  useEffect(() => {
    if (!socket) return;
    socket.emit("comm:join", channel);
    const onMessage = ({ line }) => setLines((prev) => (line?.id && prev.some((x) => x.id === line.id) ? prev : [...prev, line]));
    socket.on("comm:message", onMessage);
    return () => socket.off("comm:message", onMessage);
  }, [socket, channel]);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }); }, [lines]);

  const send = () => {
    const body = draft.trim().slice(0, 500);
    if (!body || !me?.handle) return;
    if (!socket) { setNotice("Live chat is temporarily unavailable; your message wasn't sent."); return; }
    const line = { id: "cc" + Date.now() + Math.random(), who: myName, handle: me.handle, body, at: Date.now() };
    setLines((prev) => [...prev, line]);
    socket.emit("comm:message", { channel, line });
    posthog.capture("club_message_sent", { clubId: slug });
    setDraft("");
    setNotice("");
  };

  return (
    <div className="card flex h-96 flex-col p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-semibold" style={{ color: "var(--muted)" }}>{clubName} · live hangout</h3>
        <span className="font-mono text-[10px]" style={{ color: socket ? "var(--brand)" : "var(--muted)" }}>{socket ? "● live" : realtimeStatus === "offline" || realtimeStatus === "reconnecting" ? "○ offline" : "◌ connecting"}</span>
      </div>
      <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto pr-1">
        {lines.length === 0 && (
          <div className="text-[11px]" style={{ color: "var(--muted-2)" }}>
            {socket ? "Nobody's said anything yet — say hi." : realtimeStatus === "offline" || realtimeStatus === "reconnecting" ? "Live chat is temporarily unavailable. You can still browse this community." : "Connecting to live chat…"}
          </div>
        )}
        {lines.map((l, i) => (
          <div key={l.id || i} className="text-sm">
            <span className="font-semibold" style={{ color: l.handle === me?.handle ? "var(--brand)" : "var(--ink)" }}>{l.who}</span>{" "}
            <span style={{ color: "var(--muted)" }}>{l.body}</span>
          </div>
        ))}
      </div>
      {notice && <p role="status" className="mt-2 text-[11px]" style={{ color: "var(--coral)" }}>{notice}</p>}
      <div className="mt-2 flex items-end gap-2">
        <label className="field-label flex-1">Message
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={!me ? "Sign in to chat" : socket ? "Message the club..." : "Live chat unavailable"}
          disabled={!me || !socket}
          className="w-full rounded-lg px-3 py-2 text-sm outline-none"
          style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)" }}
        /></label>
        <button onClick={send} disabled={!me || !socket} className="btn-brand rounded-lg px-3 text-sm disabled:opacity-50">Send</button>
      </div>
      <p className="mt-2 text-[10px]" style={{ color: "var(--muted-2)" }}>Chat is live-only and isn&apos;t saved. Use Discussion for posts that stick around.</p>
    </div>
  );
}
