"use client";
import { Heart } from "lucide-react";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Comment section for the watch page — threaded one level, likes, edit/delete, report. */

function ago(at) {
  if (!at) return "";
  const ms = Date.now() - new Date(at).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function Avatar({ src, name }) {
  return src
    ? <img src={src} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
    : <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(name || "?").charAt(0).toUpperCase()}</span>;
}

export default function Comments({ slug }) {
  const [me, setMe] = useState(null);
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [editing, setEditing] = useState(null);
  const [editDraft, setEditDraft] = useState("");
  const [reporting, setReporting] = useState(null);
  const [reportDraft, setReportDraft] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => {}); }, []);
  useEffect(() => {
    let alive = true;
    fetch("/api/comments?slug=" + encodeURIComponent(slug), { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (alive && d.ok) setComments(d.comments || []); }).catch(() => {});
    return () => { alive = false; };
  }, [slug]);

  const flash = (m) => { setNote(m); setTimeout(() => setNote(""), 3000); };

  async function post(body, parent) {
    const d = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ slug, body, parent }) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) { flash(d.error || "Could not post."); return false; }
    setComments((c) => [d.comment, ...c]);
    return true;
  }
  const submit = async () => { const b = draft.trim(); if (!b) return; if (await post(b, null)) setDraft(""); };
  const submitReply = async () => { const b = replyDraft.trim(); if (!b || !replyTo) return; if (await post(b, replyTo)) { setReplyDraft(""); setReplyTo(null); } };

  async function toggleLike(c) {
    if (!me?.handle) { window.location.href = "/login"; return; }
    const d = await fetch("/api/comments", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ id: c.id, action: "like" }) }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) setComments((rows) => rows.map((x) => (x.id === c.id ? { ...x, likeCount: d.likeCount, likedByMe: d.likedByMe } : x)));
  }
  async function saveEdit(c) {
    const b = editDraft.trim(); if (!b) return;
    const d = await fetch("/api/comments", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ id: c.id, body: b }) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) { flash(d.error || "Could not save."); return; }
    setComments((rows) => rows.map((x) => (x.id === c.id ? d.comment : x)));
    setEditing(null);
  }
  async function remove(c) {
    const d = await fetch("/api/comments", { method: "DELETE", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ id: c.id }) }).then((r) => r.json()).catch(() => ({}));
    if (!d.ok) { flash(d.error || "Could not delete."); return; }
    setComments((rows) => rows.filter((x) => x.id !== c.id && x.parent !== c.id));
  }
  async function submitReport(c) {
    const reason = reportDraft.trim();
    if (!reason) return;
    const d = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ targetType: "comment", targetId: c.id, context: slug, reason }) }).then((r) => r.json()).catch(() => ({}));
    setReporting(null); setReportDraft("");
    flash(d.ok ? "Reported. Thanks for keeping YouToo friendly." : d.error || "Could not report.");
  }

  const topLevel = comments.filter((c) => !c.parent);
  const repliesFor = (id) => comments.filter((c) => c.parent === id).slice().reverse();

  const Item = ({ c, isReply }) => (
    <div className={`flex gap-3 ${isReply ? "ml-11" : ""}`}>
      <Avatar src={c.authorAvatar} name={c.authorName} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <Link href={`/u/${c.authorHandle}`} className="text-xs font-semibold">{c.authorName}</Link>
          <span className="font-mono text-[10px]" style={{ color: "var(--muted)" }}>@{c.authorHandle} · {ago(c.at)}{c.edited ? " · edited" : ""}</span>
        </div>
        {editing === c.id ? (
          <div className="mt-1 flex gap-2">
            <input value={editDraft} onChange={(e) => setEditDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && saveEdit(c)} className="field text-sm" />
            <button onClick={() => saveEdit(c)} className="btn-brand rounded-lg px-3 text-xs">Save</button>
            <button onClick={() => setEditing(null)} className="text-xs" style={{ color: "var(--muted)" }}>Cancel</button>
          </div>
        ) : (
          <p className="mt-0.5 text-sm" style={{ color: "var(--ink)" }}>{c.body}</p>
        )}
        <div className="mt-1 flex gap-3 text-[11px]">
          <button onClick={() => toggleLike(c)} className="inline-flex items-center gap-1" style={{ color: c.likedByMe ? "var(--brand)" : "var(--muted)" }}><Heart size={12} fill={c.likedByMe ? "currentColor" : "none"} aria-hidden /> {c.likeCount || 0}</button>
          {!isReply && me?.handle && <button onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyDraft(""); }} style={{ color: "var(--muted)" }}>Reply</button>}
          {me?.handle === c.authorHandle && <button onClick={() => { setEditing(c.id); setEditDraft(c.body); }} style={{ color: "var(--muted)" }}>Edit</button>}
          {me?.handle === c.authorHandle && <button onClick={() => remove(c)} style={{ color: "var(--coral)" }}>Delete</button>}
          {me?.handle && me.handle !== c.authorHandle && <button onClick={() => { setReporting(reporting === c.id ? null : c.id); setReportDraft(""); }} style={{ color: "var(--muted)" }}>Report</button>}
        </div>
        {reporting === c.id && (
          <div className="mt-2 flex gap-2">
            <label className="field-label flex-1">Reason for reporting<input value={reportDraft} onChange={(e) => setReportDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitReport(c)} maxLength={500} placeholder="Why are you reporting this comment?" className="field text-sm" autoFocus /></label>
            <button onClick={() => submitReport(c)} className="shrink-0 rounded-lg px-3 text-xs font-semibold" style={{ border: "1px solid var(--coral)", color: "var(--coral)" }}>Report</button>
          </div>
        )}
        {replyTo === c.id && (
          <div className="mt-2 flex gap-2">
            <label className="field-label flex-1">Reply to {c.authorHandle}<input value={replyDraft} onChange={(e) => setReplyDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitReply()} placeholder={`Reply to @${c.authorHandle}...`} className="field text-sm" autoFocus /></label>
            <button onClick={submitReply} className="btn-brand rounded-lg px-3 text-xs">Reply</button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section className="card p-4">
      <h2 className="font-display text-lg font-bold">{comments.length ? `${comments.length} comment${comments.length === 1 ? "" : "s"}` : "Comments"}</h2>
      {me?.handle ? (
        <div className="mt-3 flex gap-2">
          <label className="field-label flex-1">Add a comment<input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} placeholder="Add a comment..." className="field text-sm" /></label>
          <button onClick={submit} className="btn-brand shrink-0 rounded-lg px-4 text-sm">Comment</button>
        </div>
      ) : (
        <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}><Link href="/login" style={{ color: "var(--brand)" }}>Sign in</Link> to join the conversation.</p>
      )}
      {note && <div className="mt-2 text-xs" style={{ color: "var(--brand)" }}>{note}</div>}
      <div className="mt-5 space-y-5">
        {topLevel.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>No comments yet — be the first.</p>}
        {topLevel.map((c) => (
          <div key={c.id} className="space-y-3">
            <Item c={c} isReply={false} />
            {repliesFor(c.id).map((r) => <Item key={r.id} c={r} isReply />)}
          </div>
        ))}
      </div>
    </section>
  );
}
