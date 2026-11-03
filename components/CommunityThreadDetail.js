"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowBigDown, ArrowBigUp } from "lucide-react";

export default function CommunityThreadDetail({ community, initialThread }) {
  const [thread, setThread] = useState(initialThread);
  const [handle, setHandle] = useState("");
  const [reply, setReply] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [voteBusy, setVoteBusy] = useState(false);
  const [vote, setVote] = useState(0);
  const score = Number.isFinite(thread.score) ? thread.score : (thread.likes || 0);

  async function requireUser() {
    if (handle) return true;
    const result = await fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    const user = result?.user;
    if (user?.handle) {
      setHandle(user.handle);
      setVote((initialThread.upvotedBy || []).includes(user.handle) ? 1 : (initialThread.downvotedBy || []).includes(user.handle) ? -1 : 0);
      return user.handle;
    }
    return false;
  }

  async function castVote(value) {
    if (voteBusy) return;
    const user = await requireUser();
    if (!user) { window.location.assign("/login"); return; }
    setVoteBusy(true); setError("");
    const next = vote === value ? 0 : value;
    const result = await fetch(`/api/clubs/${encodeURIComponent(community.slug)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
      body: JSON.stringify({ action: "votethread", id: thread._id, value }),
    }).then((r) => r.json()).catch(() => ({}));
    setVoteBusy(false);
    if (!result.ok) { setError(result.error || "Could not save your vote."); return; }
    setVote(result.vote ?? next);
    setThread((current) => ({ ...current, score: result.score }));
  }

  async function sendReply(event) {
    event.preventDefault();
    const text = reply.trim();
    if (!text || busy) return;
    const user = await requireUser();
    if (!user) { window.location.assign("/login"); return; }
    setBusy(true); setError("");
    const result = await fetch(`/api/clubs/${encodeURIComponent(community.slug)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
      body: JSON.stringify({ action: "reply", id: thread._id, body: text, parentId: replyTo || "" }),
    }).then((r) => r.json()).catch(() => ({}));
    setBusy(false);
    if (!result.ok) { setError(result.error || "Could not post your comment."); return; }
    setThread((current) => ({ ...current, replies: [...(current.replies || []), result.reply] }));
    setReply(""); setReplyTo(null);
  }

  async function reportThread() {
    const user = await requireUser();
    if (!user) { window.location.assign("/login"); return; }
    const result = await fetch("/api/report", {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
      body: JSON.stringify({ targetType: "thread", targetId: thread._id, context: community.slug, reason: "Reported from community thread" }),
    }).then((r) => r.json()).catch(() => ({}));
    setError(result.ok ? "Report sent to the moderation team." : (result.error || "Could not send this report."));
  }

  const replies = thread.replies || [];
  const roots = replies.filter((item) => !item.parentId || !replies.some((parent) => String(parent._id) === String(item.parentId)));
  function renderReply(item, depth = 0) {
    if (depth > 5) return null;
    return <div key={item._id} className="border-l pl-3" style={{ borderColor: "var(--line)", marginLeft: depth ? 12 : 0 }}>
      <div className="text-sm"><Link href={`/u/${encodeURIComponent(item.authorHandle || "")}`} className="font-semibold hover:underline">{item.author || item.authorHandle || "YouToo member"}</Link><span className="ml-2 whitespace-pre-wrap" style={{ color: "var(--muted)" }}>{item.body}</span></div>
      <button onClick={() => { setReplyTo(item._id); document.getElementById("community-reply")?.focus(); }} className="my-1 text-xs" style={{ color: "var(--muted-2)" }}>Reply</button>
      <div className="space-y-2">{replies.filter((child) => String(child.parentId) === String(item._id)).map((child) => renderReply(child, depth + 1))}</div>
    </div>;
  }

  return <article className="mx-auto max-w-4xl space-y-5">
    <nav aria-label="Breadcrumb" className="text-sm" style={{ color: "var(--muted)" }}><Link href="/communities" className="hover:underline">Communities</Link><span className="mx-2">/</span><Link href={`/communities/${encodeURIComponent(community.slug)}`} className="hover:underline">{community.name}</Link></nav>
    <div className="card flex gap-4 p-5 sm:p-7">
      <div className="flex shrink-0 flex-col items-center gap-1 rounded-xl px-1.5 py-2" style={{ background: "var(--panel-2)" }}>
        <button disabled={voteBusy} onClick={() => castVote(1)} aria-label="Upvote thread" style={{ color: vote === 1 ? "var(--brand)" : "var(--muted-2)" }}><ArrowBigUp size={26} fill={vote === 1 ? "currentColor" : "none"} /></button>
        <span className="font-mono text-sm font-bold">{score}</span>
        <button disabled={voteBusy} onClick={() => castVote(-1)} aria-label="Downvote thread" style={{ color: vote === -1 ? "var(--coral)" : "var(--muted-2)" }}><ArrowBigDown size={26} fill={vote === -1 ? "currentColor" : "none"} /></button>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs" style={{ color: "var(--muted-2)" }}>Posted in <Link href={`/communities/${encodeURIComponent(community.slug)}`} className="font-semibold hover:underline">{community.name}</Link> · by <Link href={`/u/${encodeURIComponent(thread.authorHandle || "")}`} className="hover:underline">{thread.author || thread.authorHandle || "YouToo member"}</Link></div>
        <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{thread.title || "Community discussion"}</h1>
        {thread.body && <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed">{thread.body}</p>}
        {thread.kind === "link" && thread.url && <a href={thread.url} target="_blank" rel="nofollow noopener noreferrer" className="mt-4 block break-all underline" style={{ color: "var(--brand)" }}>{thread.url}</a>}
        {thread.kind === "image" && thread.imageUrl && <img src={thread.imageUrl} alt={thread.title} className="mt-4 max-h-[720px] max-w-full rounded-xl object-contain" />}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs" style={{ color: "var(--muted-2)" }}><span>{replies.length} comments · {thread.createdAt ? new Date(thread.createdAt).toISOString().slice(0, 10) : ""}</span><button onClick={reportThread} className="underline">Report</button><button onClick={() => navigator.clipboard?.writeText(window.location.href)} className="underline">Copy link</button></div>
      </div>
    </div>
    <section aria-labelledby="comments-heading" className="card space-y-4 p-5">
      <h2 id="comments-heading" className="font-display text-xl font-bold">Comments ({replies.length})</h2>
      <form onSubmit={sendReply} className="space-y-2">
        {replyTo && <div className="text-xs" style={{ color: "var(--muted)" }}>Replying to a comment <button type="button" onClick={() => setReplyTo(null)} className="underline">Cancel</button></div>}
        <label htmlFor="community-reply" className="field-label">Add to the discussion<textarea id="community-reply" value={reply} onChange={(event) => setReply(event.target.value)} maxLength={500} rows={3} placeholder="Add to the discussion…" className="field resize-y" /></label>
        <div className="flex items-center justify-between"><span className="text-xs" style={{ color: "var(--muted-2)" }}>Be thoughtful. Comments are public.</span><button disabled={busy || !reply.trim()} className="btn-brand rounded-xl px-4 py-2 text-sm disabled:opacity-50">{busy ? "Posting…" : "Comment"}</button></div>
      </form>
      {error && <p role="alert" className="text-sm" style={{ color: "var(--coral)" }}>{error}</p>}
      {roots.length ? <div className="space-y-4">{roots.map((item) => renderReply(item))}</div> : <p className="text-sm" style={{ color: "var(--muted)" }}>No comments yet. Start the conversation.</p>}
    </section>
  </article>;
}
