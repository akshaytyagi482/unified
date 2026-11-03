"use client";

import { useState } from "react";

const CATS = ["science", "food", "outdoors", "music", "making", "travel", "gaming", "coding", "education", "podcasts", "lofi", "irl"];

export default function AddVideoByLink() {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("science");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(null); // { slug }

  async function submit() {
    setErr(""); setDone(null); setBusy(true);
    try {
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ url, title, description, category }),
      });
      if (res.status === 401) { window.location.href = "/login"; return; }
      const d = await res.json().catch(() => ({}));
      if (!d.ok) { setErr(d.error || "Couldn’t add that video."); setBusy(false); return; }
      setDone({ slug: d.slug }); setUrl(""); setTitle(""); setDescription(""); setBusy(false);
    } catch { setErr("Network error. Please try again."); setBusy(false); }
  }

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-lg" style={{ background: "var(--panel-2)", color: "var(--brand)" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>
        </span>
        <div><div className="font-display text-lg font-bold">Add a video</div><div className="text-xs" style={{ color: "var(--muted)" }}>Paste any YouTube link — it’s added as an embed, no hosting cost.</div></div>
      </div>

      <div className="mt-3 space-y-2.5">
        <label className="field-label">YouTube video URL<input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtube.com/watch?v=…" className="field" /></label>
        <label className="field-label">Video title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="field" /></label>
        <label className="field-label">Description (optional)<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Description (optional)" className="field resize-y" /></label>
        <label className="field-label">Video category<select value={category} onChange={(e) => setCategory(e.target.value)} className="field" style={{ appearance: "auto" }}>
          {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select></label>
        {err && <div className="rounded-lg px-3 py-2 text-xs" style={{ background: "color-mix(in srgb, var(--coral) 15%, transparent)", color: "var(--coral)" }}>{err}</div>}
        {done && (
          <div className="rounded-lg px-3 py-2 text-xs" style={{ background: "color-mix(in srgb, var(--brand) 15%, transparent)", color: "var(--brand)" }}>
            Added! <a href={`/watch/${done.slug}`} style={{ textDecoration: "underline" }}>Watch it →</a>
          </div>
        )}
        <button disabled={busy} onClick={submit} className="btn-brand w-full rounded-xl py-2.5 text-sm font-bold disabled:opacity-60">
          {busy ? "Adding…" : "Add video"}
        </button>
      </div>
    </div>
  );
}
