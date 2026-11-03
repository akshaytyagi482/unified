"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";

const STATUS_LABEL = { open: "Open", "in-production": "In production", fulfilled: "Fulfilled" };
const STATUS_COLOR = { open: "var(--brand)", "in-production": "var(--amber)", fulfilled: "var(--muted)" };

export default function BountyBoard({ bounties }) {
  const [rows, setRows] = useState(bounties);
  const [voted, setVoted] = useState({});
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState("");
  const [detail, setDetail] = useState("");
  const [err, setErr] = useState("");
  const [me, setMe] = useState(null);

  useEffect(() => { fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => setMe(d?.user || null)).catch(() => {}); }, []);
  const sortByVotes = (a) => [...a].sort((x, y) => y.votes - x.votes);
  const keyOf = (b) => b._id ?? b.title;

  const submit = async () => {
    if (!draft.trim()) { return; }
    setErr("");
    const res = await fetch("/api/bounties", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ title: draft.trim(), detail: detail.trim() }) });
    if (res.status === 401) { window.location.href = "/login"; return; }
    const d = await res.json().catch(() => ({}));
    if (!d.ok) { setErr(d.error || "Could not post that."); return; }
    setRows((r) => sortByVotes([d.bounty, ...r]));
    setVoted((v) => ({ ...v, [keyOf(d.bounty)]: true }));
    setDraft(""); setDetail("");
  };

  const upvote = async (b) => {
    const key = keyOf(b);
    const was = !!voted[key];
    setVoted((v) => ({ ...v, [key]: !was }));
    setRows((r) => sortByVotes(r.map((x) => (keyOf(x) === key ? { ...x, votes: x.votes + (was ? -1 : 1) } : x))));
    if (!b._id) return;
    const res = await fetch("/api/bounties/" + b._id, { method: "POST", credentials: "same-origin" });
    if (res.status === 401) { window.location.href = "/login"; return; }
    const d = await res.json().catch(() => ({}));
    if (d.ok && typeof d.votes === "number") {
      setRows((r) => sortByVotes(r.map((x) => (x._id === b._id ? { ...x, votes: d.votes } : x))));
      setVoted((v) => ({ ...v, [key]: d.voted }));
    }
  };

  const shown = useMemo(() => (filter === "all" ? rows : rows.filter((b) => b.status === filter)), [rows, filter]);

  const canDelete = (b) => me && (b.submittedBy === me.handle || b.creatorHandle === me.handle);
  const isCreator = (b) => me && b._id && b.creatorHandle === me.handle;
  const removeBounty = async (b) => {
    setRows((r) => r.filter((x) => (x._id ?? x.title) !== (b._id ?? b.title)));
    if (!b._id) return;
    await fetch("/api/bounties/" + b._id, { method: "DELETE", credentials: "same-origin" });
  };
  const setStatus = async (b, status) => {
    setRows((r) => r.map((x) => (x._id === b._id ? { ...x, status } : x)));
    await fetch("/api/bounties/" + b._id, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ status }) });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Bounty Board</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Suggest what you want to see. Upvote the best ideas. Creators pick bounties to fulfill.</p>
      </div>

      <div className="card p-4">
        <div className="text-sm font-semibold">Submit an idea</div>
        <label className="field-label mt-2">Video idea<input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={me ? "A video you'd love to see…" : "Sign in to post an idea…"} className="w-full rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)" }} /></label>
        <label className="field-label mt-2">Details (optional)<textarea value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Any details (optional)" rows={2} className="w-full resize-none rounded-lg px-3 py-2 text-sm outline-none" style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)" }} /></label>
        {err && <div className="mt-2 text-xs" style={{ color: "var(--coral)" }}>{err}</div>}
        <button onClick={submit} className="btn-brand mt-2 rounded-lg px-4 py-2 text-sm">Post bounty</button>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "open", "in-production", "fulfilled"].map((f) => (
          <button key={f} onClick={() => setFilter(f)} className="chip" data-active={filter === f ? "true" : "false"}>{f === "all" ? "All" : STATUS_LABEL[f]}</button>
        ))}
      </div>

      <div className="space-y-3">
        {shown.length === 0 && (
          <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>
            No bounties yet - be the first to post one.
          </div>
        )}
        {shown.map((b) => {
          const key = keyOf(b);
          return (
            <div key={key} className="card flex items-start gap-4 p-4">
              <button onClick={() => upvote(b)} className="flex w-14 shrink-0 flex-col items-center rounded-xl py-2" style={{ border: "1px solid var(--line-2)", background: voted[key] ? "var(--brand)" : "transparent", color: voted[key] ? "var(--brand-ink)" : "var(--ink)" }}>
                <span className="text-sm">▲</span><span className="font-mono text-sm font-bold">{b.votes}</span>
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">{b.title}</h2>
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase" style={{ background: "var(--panel-3)", color: STATUS_COLOR[b.status] }}>{STATUS_LABEL[b.status]}</span>
                </div>
                {b.detail && <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{b.detail}</p>}
                <div className="mt-1 font-mono text-[11px]" style={{ color: "var(--muted-2)" }}>
                  by <Link href={`/u/${b.submittedBy}`} style={{ color: "var(--muted)" }}>@{b.submittedBy}</Link> · for <Link href={`/u/${b.creatorHandle}`} style={{ color: "var(--muted)" }}>@{b.creatorHandle}</Link>
                </div>
                {(canDelete(b) || isCreator(b)) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    {isCreator(b) && ["open", "in-production", "fulfilled"].map((s) => (
                      <button key={s} onClick={() => setStatus(b, s)} className="chip" data-active={b.status === s ? "true" : "false"}>{STATUS_LABEL[s]}</button>
                    ))}
                    {canDelete(b) && <button onClick={() => removeBounty(b)} style={{ color: "var(--coral)" }}>Delete</button>}
                  </div>
                )}
                {b.creatorNote && <div className="mt-2 flex items-start gap-1.5 rounded-lg p-2 text-xs" style={{ background: "var(--panel-3)", color: "var(--brand)" }}><Pencil size={12} className="mt-0.5 shrink-0" aria-hidden /><span>Creator: {b.creatorNote}</span></div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
