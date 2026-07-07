"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { users as seedUsers } from "@/lib/seedData";
import { useSocket } from "@/lib/useSocket";

const label = { watching: "watching now", online: "online", idle: "away", offline: "offline" };

export default function FriendsRail() {
  const base = seedUsers.filter((u) => !u.isCreator);
  const [people, setPeople] = useState(base);
  const [adding, setAdding] = useState(false);
  const [handle, setHandle] = useState("");
  const [note, setNote] = useState("");
  const socket = useSocket();

  // Local mode: gently simulate presence drift so the rail feels alive.
  useEffect(() => {
    if (socket) return;
    const states = ["watching", "online", "idle", "offline"];
    const id = setInterval(() => {
      setPeople((prev) => prev.map((p) => (Math.random() < 0.15 ? { ...p, presence: states[Math.floor(Math.random() * 3)] } : p)));
    }, 4000);
    return () => clearInterval(id);
  }, [socket]);

  // Connected: reflect real presence pushed by the socket server.
  useEffect(() => {
    if (!socket) return;
    const onPresence = (list) => {
      setPeople((prev) => prev.map((p) => {
        const hit = Array.isArray(list) && list.find((x) => x.handle === p.handle);
        return hit ? { ...p, presence: hit.presence || p.presence } : p;
      }));
    };
    socket.on("presence:update", onPresence);
    return () => socket.off("presence:update", onPresence);
  }, [socket]);

  async function addFriend() {
    const h = handle.trim().toLowerCase().replace(/^@/, "");
    if (!h) return;
    setNote("");
    const res = await fetch("/api/friends", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "request", handle: h }) });
    if (res.status === 401) { window.location.href = "/login"; return; }
    const d = await res.json().catch(() => ({}));
    if (!d.ok && res.status >= 400) { setNote(d.error || "Couldn't send request."); return; }
    setPeople((prev) => (prev.some((p) => p.handle === h) ? prev : [{ handle: h, name: h, presence: "online" }, ...prev]));
    setHandle(""); setNote("Request sent to @" + h);
  }

  const online = people.filter((p) => p.presence !== "offline").length;

  return (
    <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-72 shrink-0 overflow-y-auto px-3 py-5 xl:block" style={{ borderLeft: "1px solid var(--line)" }}>
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="font-display text-sm font-bold">Friends</h2>
        <button onClick={() => setAdding((v) => !v)} className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>＋ Add</button>
      </div>

      {adding && (
        <div className="card mb-3 space-y-2 p-3">
          <div className="text-[11px] font-semibold" style={{ color: "var(--muted)" }}>Add a friend by handle</div>
          <div className="flex gap-2">
            <input value={handle} onChange={(e) => setHandle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addFriend()} placeholder="@handle" className="w-full rounded-lg px-2.5 py-1.5 text-sm outline-none" style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)", color: "var(--ink)" }} />
            <button onClick={addFriend} className="btn-brand rounded-lg px-3 text-xs">Add</button>
          </div>
          {note && <div className="text-[11px]" style={{ color: "var(--brand)" }}>{note}</div>}
        </div>
      )}

      <div className="mb-2 px-1 font-mono text-[11px]" style={{ color: "var(--brand)" }}>{online} active</div>

      <div className="space-y-1.5">
        {people.map((p) => (
          <div key={p.handle} className="flex items-center gap-3 rounded-xl px-2 py-2" style={{ background: p.presence === "watching" ? "var(--panel-2)" : "transparent" }}>
            <div className="relative">
              {p.avatar ? (
                <img src={p.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <span className="grid h-9 w-9 place-items-center rounded-full text-xs font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(p.name || p.handle).charAt(0).toUpperCase()}</span>
              )}
              <span className={`presence-dot presence-${p.presence} absolute -bottom-0.5 -right-0.5`} style={{ outline: "2px solid var(--bg)" }} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{p.name}</div>
              <div className="truncate text-[11px]" style={{ color: "var(--muted)" }}>
                {p.presence === "watching" ? <span style={{ color: "var(--brand)" }}>● {label[p.presence]}</span> : label[p.presence]}
              </div>
            </div>
            {p.presence === "watching" && (
              <Link href="/watch/aurora-from-orbit" className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>Join</Link>
            )}
          </div>
        ))}
      </div>

      <div className="card mt-5 p-3">
        <div className="text-xs font-semibold">Start a watch party</div>
        <p className="mt-1 text-[11px]" style={{ color: "var(--muted)" }}>Up to 30 friends, one video, your own controls.</p>
        <Link href="/watch/lofi-study-session" className="mt-2 block rounded-lg py-1.5 text-center text-[11px] font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>Pick a video →</Link>
      </div>
    </aside>
  );
}
