"use client";
import { useEffect, useState } from "react";

const TAKEDOWNABLE = new Set(["comment", "thread", "fanart", "bounty", "video", "message"]);

export default function ModerationPage() {
  const [state, setState] = useState("loading");
  const [reports, setReports] = useState([]);
  const [dev, setDev] = useState(false);
  const [banHandle, setBanHandle] = useState("");
  const [note, setNote] = useState("");

  const load = () => fetch("/api/reports", { credentials: "same-origin" }).then(async (r) => {
    if (r.status === 401) { window.location.href = "/login"; return; }
    if (r.status === 403) { setState("forbidden"); return; }
    const d = await r.json(); if (d.ok) { setReports(d.reports || []); setDev(!!d.dev); setState("ok"); }
  }).catch(() => setState("forbidden"));
  useEffect(() => { load(); }, []);

  const flash = (m) => { setNote(m); setTimeout(() => setNote(""), 4000); };

  async function resolve(id) {
    setReports((rs) => rs.map((r) => (r.id === id ? { ...r, resolved: true } : r)));
    await fetch("/api/reports", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ id, resolved: true }) });
  }

  async function act(body, okMsg) {
    const d = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({}));
    flash(d.ok ? okMsg : d.error || "Action failed.");
    return d.ok;
  }

  async function takedown(r) {
    const ok = await act({ action: "takedown", targetType: r.targetType, targetId: r.targetId, context: r.context }, "Content removed.");
    if (ok) resolve(r.id);
  }
  async function banUser(handle) {
    const h = String(handle || banHandle).toLowerCase().replace(/^@/, "").trim();
    if (!h) return;
    if (await act({ action: "ban", handle: h }, `@${h} suspended.`)) setBanHandle("");
  }
  async function unbanUser() {
    const h = banHandle.toLowerCase().replace(/^@/, "").trim();
    if (!h) return;
    if (await act({ action: "unban", handle: h }, `@${h} unsuspended.`)) setBanHandle("");
  }

  if (state === "loading") return <p className="text-sm" style={{ color: "var(--muted)" }}>Loading…</p>;
  if (state === "forbidden") return (
    <div className="py-16 text-center">
      <h1 className="font-display text-2xl font-extrabold">Moderation</h1>
      <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>Admins only. Add your handle to <code>ADMIN_HANDLES</code> or set <code>isAdmin: true</code> on your user in the database.</p>
    </div>
  );
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Moderation queue</h1>
      {dev && <div className="rounded-xl px-3 py-2 text-xs" style={{ background: "var(--panel-2)", border: "1px solid var(--line)", color: "var(--amber)" }}>Dev mode — reports are in-memory and reset on restart. In production this page is gated to admins.</div>}

      <div className="card flex flex-wrap items-center gap-2 p-3">
        <span className="text-xs font-semibold" style={{ color: "var(--muted)" }}>Suspend account</span>
        <label className="field-label">Account handle<input value={banHandle} onChange={(e) => setBanHandle(e.target.value)} placeholder="@handle" className="field max-w-[180px]" /></label>
        <button onClick={() => banUser()} className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ background: "var(--coral)", color: "#fff" }}>Ban</button>
        <button onClick={unbanUser} className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Unban</button>
        <span className="text-[11px]" style={{ color: "var(--muted-2)" }}>Banned users can't log in or post; their content stays until taken down.</span>
      </div>
      {note && <div className="rounded-lg px-3 py-1.5 text-xs" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{note}</div>}

      {reports.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>No reports right now — the queue is clear.</p>}
      <div className="space-y-2">
        {reports.map((r) => (
          <div key={r.id} className="card flex flex-wrap items-start gap-3 p-4" style={{ opacity: r.resolved ? 0.55 : 1 }}>
            <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{r.targetType}</span>
            <div className="min-w-0 flex-1">
              <div className="text-sm">{r.reason || "(no reason given)"}</div>
              <div className="mt-1 font-mono text-[11px]" style={{ color: "var(--muted-2)" }}>by @{r.byHandle} · target {r.targetId || "—"}{r.context ? " · " + r.context : ""}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {r.targetType === "user" && !r.resolved && (
                <button onClick={() => banUser(r.targetId)} className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ background: "var(--coral)", color: "#fff" }}>Ban @{r.targetId}</button>
              )}
              {TAKEDOWNABLE.has(r.targetType) && !r.resolved && (
                <button onClick={() => takedown(r)} className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--coral)", color: "var(--coral)" }}>Remove content</button>
              )}
              {r.resolved ? <span className="text-[11px]" style={{ color: "var(--muted)" }}>resolved ✓</span> : <button onClick={() => resolve(r.id)} className="btn-brand rounded-lg px-3 py-1.5 text-xs">Resolve</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
