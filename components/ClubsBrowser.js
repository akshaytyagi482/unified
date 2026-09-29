"use client";
import { Heart } from "lucide-react";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import VoiceChannel from "@/components/VoiceChannel";
import ClubChat from "@/components/ClubChat";
import ConfirmButton from "@/components/ConfirmButton";
import posthog from "posthog-js";

const im = (id, w = 640) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

export default function ClubsBrowser({ clubs: initial }) {
  const [me, setMe] = useState(null);
  const [query, setQuery] = useState("");
  const [clubs, setClubs] = useState(initial || []);
  const [activeSlug, setActiveSlug] = useState(null);
  const [club, setClub] = useState(null);
  const [tab, setTab] = useState("discussion");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [thread, setThread] = useState("");
  const [art, setArt] = useState({ image: "", caption: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [flash, setFlash] = useState("");
  const [editingThread, setEditingThread] = useState(null);
  const [editThreadText, setEditThreadText] = useState("");
  const [replyOpen, setReplyOpen] = useState(null);
  const [replyText, setReplyText] = useState("");

  const say = (m) => { setFlash(m); setTimeout(() => setFlash(""), 2500); };

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => {}); }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      fetch("/api/clubs?q=" + encodeURIComponent(query), { credentials: "same-origin" }).then((r) => r.json()).then((d) => setClubs(d.clubs || [])).catch(() => {});
    }, 220);
    return () => clearTimeout(id);
  }, [query]);

  const openClub = useCallback(async (slug) => {
    setActiveSlug(slug); setTab("discussion"); setClub(null); setErr("");
    const d = await fetch("/api/clubs/" + slug, { credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
    if (d?.club) setClub(d.club);
  }, []);

  const requireAuth = () => { if (!me) { window.location.href = "/login"; return false; } return true; };
  const refreshList = () => fetch("/api/clubs?q=", { credentials: "same-origin" }).then((r) => r.json()).then((x) => setClubs(x.clubs || [])).catch(() => {});
  const act = (payload) => fetch("/api/clubs/" + club.slug, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(payload) }).then((r) => r.json()).catch(() => ({}));
  const report = async (targetType, targetId) => { if (!requireAuth()) return; await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ targetType, targetId, context: club.slug, reason: "Reported from club" }) }); say("Reported to moderators."); };

  async function createClub() {
    if (!requireAuth()) return;
    setBusy(true); setErr("");
    const d = await fetch("/api/clubs", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(form) }).then((r) => r.json()).catch(() => ({}));
    setBusy(false);
    if (!d.ok) { setErr(d.error || "Could not create club."); return; }
    setCreating(false); setForm({ name: "", description: "" });
    await refreshList(); openClub(d.slug);
  }

  async function toggleJoin() {
    if (!requireAuth()) return;
    const d = await act({ action: "join" });
    if (d.ok) { const has = club?.members?.includes(me.handle); setClub((c) => { const joined = c.members?.includes(me.handle); const members = joined ? c.members.filter((h) => h !== me.handle) : [...(c.members || []), me.handle]; return { ...c, members, memberCount: d.memberCount ?? (c.memberCount || 0) + (joined ? -1 : 1) }; }); posthog.capture(has ? "club_left" : "club_joined", { clubId: club.slug }); }
  }

  async function deleteClub() {
    if (!requireAuth()) return;
    const d = await fetch("/api/clubs/" + club.slug, { method: "DELETE", credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    if (d.ok) { setActiveSlug(null); setClub(null); await refreshList(); } else setErr(d.error || "Could not delete.");
  }

  async function postThread() {
    if (!requireAuth() || !thread.trim()) return;
    const d = await act({ action: "thread", body: thread });
    if (d.ok) { setClub((c) => ({ ...c, threads: [d.thread, ...(c.threads || [])] })); setThread(""); posthog.capture("club_post_created", { clubId: club.slug }); }
  }
  async function likeThread(th) {
    if (!requireAuth()) return;
    const liked = (th.likedBy || []).includes(me.handle);
    setClub((c) => ({ ...c, threads: c.threads.map((x) => (x._id === th._id ? { ...x, likes: (x.likes || 0) + (liked ? -1 : 1), likedBy: liked ? (x.likedBy || []).filter((h) => h !== me.handle) : [...(x.likedBy || []), me.handle] } : x)) }));
    const d = await act({ action: "likethread", id: th._id });
    if (d.ok && !liked) posthog.capture("club_post_liked", { clubId: club.slug, postId: th._id });
    if (d.ok && typeof d.likes === "number") setClub((c) => ({ ...c, threads: c.threads.map((x) => (x._id === th._id ? { ...x, likes: d.likes } : x)) }));
  }
  async function delThread(th) { if (!requireAuth()) return; setClub((c) => ({ ...c, threads: c.threads.filter((x) => x._id !== th._id) })); await act({ action: "delthread", id: th._id }); }
  async function saveEditThread(th) { const nb = editThreadText.trim(); if (!nb) { setEditingThread(null); return; } setClub((c) => ({ ...c, threads: c.threads.map((x) => (x._id === th._id ? { ...x, body: nb } : x)) })); setEditingThread(null); await act({ action: "editthread", id: th._id, body: nb }); }
  async function sendReply(th) { const rb = replyText.trim(); if (!requireAuth() || !rb) return; const d = await act({ action: "reply", id: th._id, body: rb }); if (d.ok && d.reply) { setClub((c) => ({ ...c, threads: c.threads.map((x) => (x._id === th._id ? { ...x, replies: [...(x.replies || []), d.reply] } : x)) })); setReplyText(""); } }

  async function postArt() {
    if (!requireAuth()) return;
    const d = await act({ action: "fanart", image: art.image, caption: art.caption });
    if (!d.ok) { setErr(d.error || "Could not add."); return; }
    setClub((c) => ({ ...c, fanArt: [d.art, ...(c.fanArt || [])] })); setArt({ image: "", caption: "" }); setErr("");
  }
  async function likeArt(a) {
    if (!requireAuth()) return;
    const liked = (a.likedBy || []).includes(me.handle);
    setClub((c) => ({ ...c, fanArt: c.fanArt.map((x) => (x._id === a._id ? { ...x, likes: (x.likes || 0) + (liked ? -1 : 1), likedBy: liked ? (x.likedBy || []).filter((h) => h !== me.handle) : [...(x.likedBy || []), me.handle] } : x)) }));
    const d = await act({ action: "likeart", id: a._id });
    if (d.ok && typeof d.likes === "number") setClub((c) => ({ ...c, fanArt: c.fanArt.map((x) => (x._id === a._id ? { ...x, likes: d.likes } : x)) }));
  }
  async function delArt(a) { if (!requireAuth()) return; setClub((c) => ({ ...c, fanArt: c.fanArt.filter((x) => x._id !== a._id) })); await act({ action: "delart", id: a._id }); }

  /* ---------- club detail ---------- */
  if (activeSlug) {
    const joined = !!(club && me && club.members?.includes(me.handle));
    const isOwner = !!(club && me && club.creatorHandle === me.handle);
    return (
      <div className="space-y-5">
        <button onClick={() => { setActiveSlug(null); setClub(null); }} className="text-sm" style={{ color: "var(--brand)" }}>← All clubs</button>
        {flash && <div className="rounded-lg px-3 py-1.5 text-[11px]" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{flash}</div>}
        {!club ? (
          <div className="py-16 text-center text-sm" style={{ color: "var(--muted)" }}>Loading club…</div>
        ) : (
          <>
            <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid var(--line-2)" }}>
              <div className="relative h-44"><img src={club.banner} alt="" className="h-full w-full object-cover" /><div className="absolute inset-0" style={{ background: "linear-gradient(180deg,transparent,var(--bg))" }} /></div>
              <div className="flex items-center gap-4 p-5">
                <div className="flex-1">
                  <h1 className="font-display text-2xl font-extrabold">{club.name}</h1>
                  <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{club.description}</p>
                  <div className="mt-1 font-mono text-xs" style={{ color: "var(--brand)" }}>{(club.memberCount || 0).toLocaleString()} members</div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <button onClick={toggleJoin} className="rounded-xl px-5 py-2.5 text-sm font-bold" style={{ background: joined ? "transparent" : "var(--brand)", color: joined ? "var(--brand)" : "var(--brand-ink)", border: joined ? "1px solid var(--line-2)" : "none" }}>{joined ? "Joined ✓" : "Join club"}</button>
                  {isOwner && <ConfirmButton onConfirm={deleteClub} confirmLabel="Delete permanently?" className="rounded-full px-2 py-0.5 text-[11px]" style={{ color: "var(--coral)" }}>Delete club</ConfirmButton>}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              {["discussion", "chat", "fan art", "voice"].map((tb) => (
                <button key={tb} onClick={() => setTab(tb)} className="chip capitalize" data-active={tab === tb ? "true" : "false"}>{tb}</button>
              ))}
            </div>

            {tab === "discussion" && (
              <div className="space-y-3">
                <div className="card flex gap-2 p-3">
                  <input value={thread} onChange={(e) => setThread(e.target.value)} onKeyDown={(e) => e.key === "Enter" && postThread()} placeholder={me ? "Start a discussion…" : "Sign in to post…"} className="field" />
                  <button onClick={postThread} className="btn-brand rounded-lg px-4 text-sm">Post</button>
                </div>
                {(club.threads || []).length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>No posts yet — be the first.</p>}
                {(club.threads || []).map((th) => {
                  const liked = (th.likedBy || []).includes(me?.handle);
                  const canManage = me && (th.authorHandle === me.handle || isOwner);
                  return (
                    <div key={th._id} className="card p-4">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/u/${th.authorHandle}`} className="text-sm font-semibold">{th.author}</Link>
                        <div className="flex gap-3 text-[11px]">
                          {canManage && editingThread !== th._id && <button onClick={() => { setEditingThread(th._id); setEditThreadText(th.body); }} style={{ color: "var(--muted)" }}>Edit</button>}
                          {canManage && <button onClick={() => delThread(th)} style={{ color: "var(--coral)" }}>Delete</button>}
                          {!canManage && me && <button onClick={() => report("thread", th._id)} style={{ color: "var(--muted)" }}>Report</button>}
                        </div>
                      </div>
                      {editingThread === th._id ? (
                        <div className="mt-2"><textarea value={editThreadText} onChange={(e) => setEditThreadText(e.target.value)} rows={2} className="field resize-y" /><div className="mt-1 flex gap-3 text-[11px]"><button onClick={() => saveEditThread(th)} style={{ color: "var(--brand)" }}>Save</button><button onClick={() => setEditingThread(null)} style={{ color: "var(--muted)" }}>Cancel</button></div></div>
                      ) : (
                        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{th.body}</p>
                      )}
                      <div className="mt-2 flex items-center gap-4 text-[11px]" style={{ color: "var(--muted-2)" }}>
                        <button onClick={() => likeThread(th)} className="inline-flex items-center gap-1" style={{ color: liked ? "var(--brand)" : "var(--muted-2)" }}><Heart size={12} fill={liked ? "currentColor" : "none"} aria-hidden /> {th.likes || 0}</button>
                        <button onClick={() => setReplyOpen(replyOpen === th._id ? null : th._id)}>{(th.replies || []).length} replies</button>
                      </div>
                      {(th.replies || []).length > 0 && (
                        <div className="mt-2 space-y-1.5 border-l pl-3" style={{ borderColor: "var(--line)" }}>
                          {(th.replies || []).map((r) => (<div key={r._id} className="text-xs"><Link href={`/u/${r.authorHandle}`} className="font-semibold">{r.author}</Link> <span style={{ color: "var(--muted)" }}>{r.body}</span></div>))}
                        </div>
                      )}
                      {replyOpen === th._id && (
                        <div className="mt-2 flex gap-2"><input value={replyText} onChange={(e) => setReplyText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendReply(th)} placeholder={me ? "Reply…" : "Sign in to reply"} className="field" /><button onClick={() => sendReply(th)} className="btn-brand rounded-lg px-3 text-xs">Reply</button></div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "fan art" && (
              <div className="space-y-3">
                <div className="card space-y-2 p-3">
                  <div className="text-xs font-semibold" style={{ color: "var(--muted)" }}>Share fan art by image link</div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input value={art.image} onChange={(e) => setArt({ ...art, image: e.target.value })} placeholder="https://image-link…" className="field" />
                    <input value={art.caption} onChange={(e) => setArt({ ...art, caption: e.target.value })} placeholder="Caption" className="field sm:max-w-[200px]" />
                    <button onClick={postArt} className="btn-brand rounded-lg px-4 py-2 text-sm">Add</button>
                  </div>
                  {err && <div className="text-xs" style={{ color: "var(--coral)" }}>{err}</div>}
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {(club.fanArt || []).map((a) => {
                    const liked = (a.likedBy || []).includes(me?.handle);
                    const canManage = me && (a.authorHandle === me.handle || isOwner);
                    return (
                      <div key={a._id || a.image} className="overflow-hidden rounded-xl2" style={{ border: "1px solid var(--line)" }}>
                        <img src={a.image?.startsWith("http") ? "/api/img?src=" + encodeURIComponent(a.image) : im(a.image)} alt={a.caption} loading="lazy" className="aspect-square w-full object-cover" />
                        <div className="p-2.5">
                          <div className="text-xs font-semibold">{a.caption}</div>
                          <div className="mt-0.5 flex items-center justify-between">
                            <Link href={`/u/${a.authorHandle}`} className="font-mono text-[10px]" style={{ color: "var(--muted)" }}>by {a.author}</Link>
                            <div className="flex gap-3 text-[11px]">
                              <button onClick={() => likeArt(a)} className="inline-flex items-center gap-1" style={{ color: liked ? "var(--brand)" : "var(--muted-2)" }}><Heart size={12} fill={liked ? "currentColor" : "none"} aria-hidden /> {a.likes || 0}</button>
                              {canManage ? <button onClick={() => delArt(a)} style={{ color: "var(--coral)" }}>Delete</button> : (me && <button onClick={() => report("fanart", a._id)} style={{ color: "var(--muted)" }}>Report</button>)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "chat" && <ClubChat slug={club.slug} clubName={club.name} me={me} />}

            {tab === "voice" && <VoiceChannel room={"club_" + club.slug} title={club.name + " · Hangout"} />}
          </>
        )}
      </div>
    );
  }

  /* ---------- club list ---------- */
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-2xl font-extrabold">Channel Clubs</h1><p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Public community spaces for the creators you love — find one, join, and jump into the conversation.</p></div>
        <button onClick={() => { requireAuth() && setCreating((v) => !v); }} className="btn-brand rounded-xl px-4 py-2 text-sm">＋ Create club</button>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-full px-4 py-2" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", maxWidth: 420 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search clubs…" className="w-full bg-transparent text-sm outline-none" style={{ color: "var(--ink)" }} />
      </div>

      {creating && (
        <div className="card mt-4 space-y-3 p-4">
          <div className="font-display font-bold">Create a club</div>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Club name" className="field" />
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="What's it about?" className="field resize-y" />
          {err && <div className="text-xs" style={{ color: "var(--coral)" }}>{err}</div>}
          <div className="flex gap-2"><button disabled={busy} onClick={createClub} className="btn-brand rounded-lg px-4 py-2 text-sm disabled:opacity-60">{busy ? "Creating…" : "Create"}</button><button onClick={() => setCreating(false)} className="rounded-lg px-4 py-2 text-sm" style={{ border: "1px solid var(--line-2)", color: "var(--muted)" }}>Cancel</button></div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {clubs.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>No clubs match “{query}”. Create it!</p>}
        {clubs.map((c) => (
          <button key={c.slug} onClick={() => openClub(c.slug)} className="group text-left">
            <div className="overflow-hidden rounded-2xl" style={{ border: "1px solid var(--line)" }}>
              <div className="relative h-32"><img src={c.banner} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /><span className="absolute left-3 top-3 h-3 w-3 rounded-full" style={{ background: c.accent }} /></div>
              <div className="p-4"><h2 className="font-display font-bold">{c.name}</h2><p className="mt-1 line-clamp-2 text-xs" style={{ color: "var(--muted)" }}>{c.description}</p><div className="mt-2 font-mono text-[11px]" style={{ color: "var(--brand)" }}>{(c.memberCount || 0).toLocaleString()} members</div></div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
