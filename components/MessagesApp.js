"use client";
import { Trash2, Pencil, Flag, Ban } from "lucide-react";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useSocket } from "@/lib/useSocket";
import posthog from "posthog-js";

const EMOJIS = ["😀","😂","😍","🔥","👏","🎬","😭","💯","👀","🙌","🥹","✨"];
const STICKERS = ["🎉","❤️","😂","👍","🔥","🍿","🚀","🌌"];
const CAP = 30;

function VideoBubble({ id, note }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line-2)", width: 260, maxWidth: "100%" }}>
      {play ? (
        <div className="aspect-video w-full bg-black">
          <iframe className="h-full w-full" src={`https://www.youtube.com/embed/${id}?autoplay=1`} title="video" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen style={{ border: 0 }} />
        </div>
      ) : (
        <button onClick={() => setPlay(true)} className="relative block w-full">
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="aspect-video w-full object-cover" />
          <span className="absolute inset-0 grid place-items-center" style={{ background: "rgba(0,0,0,.25)" }}><span className="grid h-11 w-11 place-items-center rounded-full" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span></span>
        </button>
      )}
      {note && <div className="px-2.5 py-1.5 text-xs" style={{ background: "var(--panel-3)", color: "var(--ink)" }}>{note}</div>}
    </div>
  );
}

const IconBtn = ({ title, ...props }) => <button {...props} title={title} aria-label={title} className="grid h-6 w-6 place-items-center rounded text-[11px]" style={{ border: "1px solid var(--line-2)", color: "var(--muted)" }} />;

function MessageText({ body, onJoinParty }) {
  return String(body || "").split(/(https?:\/\/[^\s]+)/g).map((part, i) => {
    const isUrl = /^https?:\/\//.test(part);
    const isParty = isUrl && /\/watch\/[^/?]+\?[^\s]*party=/.test(part);
    if (!isUrl) return part;
    return <span key={i} className="message-link"><a href={part} className="break-all underline" style={{ color: "inherit" }} target="_blank" rel="noreferrer">{part}</a>{isParty && <button onClick={() => onJoinParty?.(part)} className="ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "var(--brand-ink)", color: "var(--brand)" }}>Join party</button>}</span>;
  });
}

export default function MessagesApp() {
  const socket = useSocket();
  const [me, setMe] = useState(null);
  const [convos, setConvos] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [thread, setThread] = useState(null);
  const [draft, setDraft] = useState("");
  const [emoji, setEmoji] = useState(false);
  const [newGroup, setNewGroup] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [blocked, setBlocked] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [flash, setFlash] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteHandle, setInviteHandle] = useState("");
  const scrollRef = useRef(null);

  const say = (m) => { setFlash(m); setTimeout(() => setFlash(""), 2500); };
  const joinParty = (url) => window.dispatchEvent(new CustomEvent("youtoo:join-party", { detail: { url } }));

  const loadConvos = useCallback(async (selectFirst = false) => {
    const d = await fetch("/api/messages", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) { setConvos(d.conversations || []); if (selectFirst && d.conversations?.[0]) setActiveId(d.conversations[0].id); }
    else if (d.error === "auth required") window.location.href = "/login";
  }, []);

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((x) => setMe(x?.user || null)); }, []);
  useEffect(() => { fetch("/api/block", { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setBlocked(d.blocked || []); }).catch(() => {}); }, []);
  useEffect(() => {
    const c = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("c") : null;
    loadConvos(!c).then(() => { if (c) setActiveId(c); });
  }, [loadConvos]);

  useEffect(() => {
    if (!activeId) return;
    fetch("/api/messages/" + activeId, { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setThread(d.thread); });
    if (socket) socket.emit("dm:join", activeId);
  }, [activeId, socket]);

  useEffect(() => {
    if (!socket) return;
    const onMsg = ({ thread: tid, line }) => {
      // A deleted conversation may still be joined by this open tab. Refresh
      // the inbox for its next message so it reappears immediately instead of
      // waiting for a page reload. The dm:inbox event below covers other tabs.
      if (tid !== activeId) {
        loadConvos();
        return;
      }
      setThread((t) => (!t || t.lines?.some((l) => l.id === line.id) ? t : { ...t, lines: [...(t.lines || []), line] }));
    };
    socket.on("dm:message", onMsg);
    return () => socket.off("dm:message", onMsg);
  }, [socket, activeId, loadConvos]);

  // A DM can be hidden locally from this inbox. When either participant sends
  // a new message, the server clears that hidden state and signals this room
  // so the conversation returns immediately without a page refresh.
  useEffect(() => {
    if (!socket) return;
    const onInbox = () => loadConvos();
    socket.on("dm:inbox", onInbox);
    return () => socket.off("dm:inbox", onInbox);
  }, [socket, loadConvos]);

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [thread]);

  const appendLine = (line) => setThread((t) => (t && !t.lines?.some((l) => l.id === line.id) ? { ...t, lines: [...(t.lines || []), line] } : t));

  async function post(payload) {
    const d = await fetch("/api/messages/" + activeId, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(payload) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok && d.line) { appendLine(d.line); if (socket) socket.emit("dm:message", { thread: activeId, line: d.line, memberHandles: d.memberHandles || [] }); }
  }
  const send = () => { if (draft.trim()) { post({ body: draft.trim() }); setDraft(""); setEmoji(false); } };
  const sendSticker = (s) => post({ sticker: s });

  async function createGroup() {
    if (!newGroup.trim()) return;
    const d = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ kind: "group", title: newGroup.trim() }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) { setShowNew(false); setNewGroup(""); await loadConvos(); setActiveId(d.id); }
  }

  const mine = (l) => me && l.authorName === me.handle;

  async function delLine(l) {
    const prevLines = thread?.lines || [];
    setThread((t) => (t ? { ...t, lines: t.lines.filter((x) => x.id !== l.id) } : t));
    const d = await fetch("/api/messages/" + activeId, { method: "DELETE", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ lineId: l.id }) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) {
      setThread((t) => (t ? { ...t, lines: prevLines } : t));
      say(d.error || "Could not delete message.");
    }
  }
  async function saveEdit(l) {
    const nb = editText.trim(); if (!nb) { setEditingId(null); return; }
    const prevLines = thread?.lines || [];
    setThread((t) => (t ? { ...t, lines: t.lines.map((x) => (x.id === l.id ? { ...x, body: nb, edited: true } : x)) } : t));
    setEditingId(null);
    const d = await fetch("/api/messages/" + activeId, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ lineId: l.id, body: nb }) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) {
      setThread((t) => (t ? { ...t, lines: prevLines } : t));
      say(d.error || "Could not edit message.");
    }
  }
  async function reportLine(l) {
    await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ targetType: "message", targetId: l.id, context: activeId, reason: "Reported from chat" }) });
    say("Reported to moderators.");
  }
  async function blockUser(h) {
    const wasBlocked = blocked.includes(h);
    await fetch("/api/block", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ handle: h }) });
    setBlocked((b) => (b.includes(h) ? b : [...b, h]));
    posthog.capture(wasBlocked ? "user_unblocked" : "user_blocked", { blockedHandle: h });
    say("Blocked @" + h + " — their messages are hidden.");
  }
  async function inviteMember() {
    const h = inviteHandle.trim().toLowerCase().replace(/^@/, ""); if (!h) return;
    const d = await fetch("/api/messages/" + activeId, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "invite", handle: h }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) { setThread((t) => (t ? { ...t, members: d.members } : t)); setInviteHandle(""); setInviteOpen(false); say("Invited @" + h); posthog.capture("friend_invited", { toHandle: h, via: "dm" }); }
    else say(d.error || "Could not invite.");
  }
  async function leaveConvo() {
    if (!activeId) return;
    await fetch("/api/messages/" + activeId, { method: "DELETE", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({}) });
    setActiveId(null); setThread(null); await loadConvos();
  }

  const visibleLines = (thread?.lines || []).filter((l) => mine(l) || !blocked.includes(l.authorName));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Messages</h1>
        <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>group cap {CAP}</span>
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-[280px_minmax(0,1fr)]">
        {/* min-w-0 beats the grid item's min-width:auto — without it a long
            nowrap preview (e.g. a party link) widens the whole column. */}
        <div className="min-w-0">
          <button onClick={() => setShowNew((v) => !v)} className="btn-brand mb-2 w-full rounded-lg py-2 text-sm">＋ New group</button>
          {showNew && (
            <div className="card mb-2 space-y-2 p-3">
              <input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} onKeyDown={(e) => e.key === "Enter" && createGroup()} placeholder="Group name" className="field" />
              <button onClick={createGroup} className="btn-brand w-full rounded-lg py-1.5 text-sm">Create</button>
            </div>
          )}
          <div className="space-y-1.5">
            {convos.map((t) => (
              <button key={t.id} onClick={() => setActiveId(t.id)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left" style={{ background: t.id === activeId ? "var(--panel-2)" : "transparent", border: t.id === activeId ? "1px solid var(--line-2)" : "1px solid transparent" }}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(t.title || "?").charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{t.title}</div><div className="truncate text-[11px]" style={{ color: "var(--muted)" }}>{t.preview || (t.kind === "group" ? `${t.members} members` : "Direct message")}</div></div>
              </button>
            ))}
            {convos.length === 0 && <p className="px-1 text-sm" style={{ color: "var(--muted)" }}>No conversations yet.</p>}
          </div>
        </div>

        <div className="card flex h-[540px] min-w-0 flex-col">
          {!thread ? (
            <div className="grid flex-1 place-items-center text-sm" style={{ color: "var(--muted)" }}>Select a conversation</div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: "var(--line)" }}>
                <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(thread.title || "?").charAt(0).toUpperCase()}</span>
                <div><div className="text-sm font-semibold">{thread.title}</div>{thread.kind === "group" && <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{thread.members}/{CAP} members</div>}</div>
                <div className="ml-auto flex items-center gap-2">
                  <span className="font-mono text-[10px]" style={{ color: socket ? "var(--brand)" : "var(--muted)" }}>{socket ? "● live" : "○ local"}</span>
                  {thread.kind === "group" && <button onClick={() => setInviteOpen((v) => !v)} className="rounded-full px-2 py-0.5 text-[11px]" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>＋ Invite</button>}
                  <button onClick={leaveConvo} title={thread.kind === "dm" ? "Delete chat" : "Leave conversation"} className="rounded-full px-2 py-0.5 text-[11px]" style={{ border: "1px solid var(--line-2)", color: "var(--coral)" }}>{thread.kind === "dm" ? "Delete chat" : "Leave"}</button>
                </div>
              </div>

              {inviteOpen && thread.kind === "group" && (
                <div className="flex items-center gap-2 border-b px-4 py-2" style={{ borderColor: "var(--line)" }}>
                  <input value={inviteHandle} onChange={(e) => setInviteHandle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && inviteMember()} placeholder="Invite by @handle" className="field" />
                  <button onClick={inviteMember} className="btn-brand rounded-lg px-3 text-xs">Invite</button>
                </div>
              )}

              {flash && <div className="px-4 py-1.5 text-[11px]" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{flash}</div>}

              <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {visibleLines.map((l, i) => (
                  <div key={l.id || i} className={`group flex items-center gap-2 ${mine(l) ? "flex-row-reverse" : "flex-row"}`}>
                    <div className={`flex min-w-0 max-w-[80%] flex-col ${mine(l) ? "items-end" : "items-start"}`}>
                      {editingId === l.id ? (
                        <div className="w-64 max-w-full">
                          <input value={editText} onChange={(e) => setEditText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveEdit(l); if (e.key === "Escape") setEditingId(null); }} className="field" autoFocus />
                          <div className="mt-1 flex gap-3 text-[11px]"><button onClick={() => saveEdit(l)} style={{ color: "var(--brand)" }}>Save</button><button onClick={() => setEditingId(null)} style={{ color: "var(--muted)" }}>Cancel</button></div>
                        </div>
                      ) : l.kind === "sticker" ? (
                        <div className="text-4xl">{l.sticker}</div>
                      ) : l.kind === "video" ? (
                        <div>{thread.kind === "group" && !mine(l) && <Link href={"/u/" + l.authorName} className="mb-0.5 block text-[10px] font-bold" style={{ color: "var(--muted)" }}>{l.authorName}</Link>}<VideoBubble id={l.videoId} note={l.body} /></div>
                      ) : (
                        <div className="message-bubble min-w-0 break-words [overflow-wrap:anywhere] rounded-2xl px-3.5 py-2 text-sm" style={{ background: mine(l) ? "var(--brand)" : "var(--panel-3)", color: mine(l) ? "var(--brand-ink)" : "var(--ink)" }}>
                          {thread.kind === "group" && !mine(l) && <Link href={"/u/" + l.authorName} className="block text-[10px] font-bold opacity-70">{l.authorName}</Link>}
                          <MessageText body={l.body} onJoinParty={joinParty} />{l.edited && <span className="ml-1 text-[10px] opacity-60">· edited</span>}
                        </div>
                      )}
                    </div>
                    {editingId !== l.id && (
                      <div className="flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                        {mine(l) ? (
                          <>
                            {l.kind === "text" && <IconBtn title="Edit" onClick={() => { setEditingId(l.id); setEditText(l.body); }}><Pencil size={11} aria-hidden /></IconBtn>}
                            <IconBtn title="Delete" onClick={() => delLine(l)}><Trash2 size={12} aria-hidden /></IconBtn>
                          </>
                        ) : (
                          <>
                            <IconBtn title="Report" onClick={() => reportLine(l)}><Flag size={11} aria-hidden /></IconBtn>
                            <IconBtn title={`Block @${l.authorName}`} onClick={() => blockUser(l.authorName)}><Ban size={11} aria-hidden /></IconBtn>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {emoji && (
                <div className="flex flex-wrap gap-1.5 border-t px-3 py-2" style={{ borderColor: "var(--line)" }}>
                  {EMOJIS.map((e) => <button key={e} onClick={() => setDraft((d) => d + e)} className="text-xl transition-transform hover:scale-125">{e}</button>)}
                  <span className="mx-1 w-px" style={{ background: "var(--line)" }} />
                  {STICKERS.map((s) => <button key={s} onClick={() => sendSticker(s)} title="Send sticker" className="text-xl transition-transform hover:scale-125" style={{ opacity: 0.9 }}>{s}</button>)}
                </div>
              )}

              <div className="flex items-center gap-2 border-t p-3" style={{ borderColor: "var(--line)" }}>
                <button onClick={() => setEmoji((v) => !v)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-lg" style={{ border: "1px solid var(--line-2)" }} title="Emoji & stickers">😊</button>
                <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Message… (paste a YouTube link to share a video)" className="field" />
                <button onClick={send} className="btn-brand shrink-0 rounded-lg px-4 text-sm">Send</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
