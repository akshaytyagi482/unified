"use client";

import { useState } from "react";

export default function MyVideos({ videos }) {
  const [rows, setRows] = useState(videos || []);
  const [msg, setMsg] = useState("");

  async function del(slug) {
    if (typeof window !== "undefined" && !window.confirm("Delete this video? This can't be undone.")) return;
    const res = await fetch("/api/videos?slug=" + encodeURIComponent(slug), { method: "DELETE", credentials: "same-origin" });
    if (res.status === 401) { window.location.href = "/login"; return; }
    const d = await res.json().catch(() => ({}));
    if (d.ok) setRows((r) => r.filter((v) => v.slug !== slug));
    else { setMsg(d.error || "Could not delete."); setTimeout(() => setMsg(""), 2500); }
  }

  if (!rows.length) return <p className="text-sm" style={{ color: "var(--muted)" }}>No videos yet — add one above.</p>;
  return (
    <div className="space-y-2">
      {msg && <div className="text-xs" style={{ color: "var(--coral)" }}>{msg}</div>}
      {rows.map((v) => (
        <div key={v.slug} className="card flex items-center gap-3 p-3">
          <img src={v.thumbnail} alt="" className="h-12 w-20 rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{v.title}</div>
            <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{(v.views || 0).toLocaleString()} views{v.exclusive ? " · exclusive" : ""}</div>
          </div>
          <a href={"/watch/" + v.slug} className="rounded-lg px-3 py-1.5 text-xs" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Open</a>
          <button onClick={() => del(v.slug)} className="rounded-lg px-3 py-1.5 text-xs" style={{ border: "1px solid var(--line-2)", color: "var(--coral)" }}>Delete</button>
        </div>
      ))}
    </div>
  );
}
