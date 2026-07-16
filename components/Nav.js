"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSocket } from "@/lib/useSocket";
import posthog from "posthog-js";

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="YouToo home">
      <span className="relative inline-flex h-9 w-9 items-center justify-center">
        <svg viewBox="0 0 40 40" className="h-9 w-9">
          <path d="M7 8 L27 20 L7 32 Z" fill="var(--brand-2)" opacity="0.55" />
          <path d="M14 8 L34 20 L14 32 Z" fill="var(--brand)" />
        </svg>
      </span>
      <span className="font-display text-[22px] font-extrabold tracking-tight leading-none">You<span style={{ color: "var(--brand)" }}>too</span></span>
      <span className="font-mono text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded" style={{ background: "var(--panel-3)", color: "var(--muted)" }}>beta</span>
    </Link>
  );
}

export default function Nav() {
  const router = useRouter();
  const socket = useSocket();
  const [me, setMe] = useState(undefined);
  const [q, setQ] = useState("");
  const [notifs, setNotifs] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => {
      if (!alive) return;
      const user = d?.user || null;
      setMe(user);
      if (user?.handle) posthog.identify(user.handle, { name: user.name || user.handle });
    }).catch(() => alive && setMe(null));
    return () => { alive = false; };
  }, []);

  const loadNotifs = () => fetch("/api/notifications", { credentials: "same-origin" }).then((r) => r.json()).then((d) => { if (d.ok) setNotifs({ items: d.items || [], unread: d.unread || 0 }); }).catch(() => {});
  useEffect(() => {
    if (!me) return;
    loadNotifs();
    const id = setInterval(loadNotifs, 30000);
    return () => clearInterval(id);
  }, [me]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => setTimeout(loadNotifs, 150);
    socket.on("party:kicked", refresh);
    return () => socket.off("party:kicked", refresh);
  }, [socket]);

  useEffect(() => {
    const onDoc = (e) => { if (bellRef.current && !bellRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function logout() { try { await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }); } catch {} posthog.reset(); window.location.href = "/"; }
  const runSearch = () => { const term = q.trim(); if (term) router.push("/search?q=" + encodeURIComponent(term)); };
  async function markAll() { await fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "readall" }) }); loadNotifs(); posthog.capture("notification_cleared", { count: notifs.unread }); }
  async function openItem(n) { setOpen(false); if (!n.read) { fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ id: n.id }) }).catch(() => {}); posthog.capture("notification_clicked", { notificationId: n.id }); } if (n.link) router.push(n.link); }

  const initial = (me?.name || me?.handle || "?").trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-50 backdrop-blur" style={{ background: "color-mix(in srgb, var(--bg) 82%, transparent)", borderBottom: "1px solid var(--line)" }}>
      <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-2.5 md:px-6">
        <Logo />

        <div className="mx-auto hidden w-full max-w-xl items-center gap-2 lg:flex">
          <div className="flex w-full items-center gap-2 rounded-full px-4 py-2" style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && runSearch()} className="w-full bg-transparent text-sm outline-none placeholder:text-muted" placeholder="Search videos, clubs, people…" aria-label="Search" />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2 shrink-0">
          <Link href="/feedback" className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }} title="Send feedback">Feedback</Link>

          <div className="relative" ref={bellRef}>
            <button onClick={() => { setOpen((v) => !v); if (!open) loadNotifs(); }} className="relative grid h-9 w-9 place-items-center rounded-full" style={{ background: "var(--panel)", border: "1px solid var(--line)" }} aria-label="Notifications">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
              {notifs.unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid min-h-[16px] min-w-[16px] place-items-center rounded-full px-1 text-[9px] font-bold" style={{ background: "var(--coral)", color: "#fff" }}>{notifs.unread > 9 ? "9+" : notifs.unread}</span>}
            </button>
            {open && (
              <div className="absolute right-0 mt-2 w-[min(20rem,92vw)] overflow-hidden rounded-xl" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", boxShadow: "0 12px 40px rgba(0,0,0,.4)" }}>
                <div className="flex items-center justify-between border-b px-3 py-2" style={{ borderColor: "var(--line)" }}>
                  <span className="text-sm font-semibold">Notifications</span>
                  {notifs.items.length > 0 && <button onClick={markAll} className="text-[11px]" style={{ color: "var(--brand)" }}>Mark all read</button>}
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {!me ? (
                    <div className="p-4 text-center text-xs" style={{ color: "var(--muted)" }}><Link href="/login" style={{ color: "var(--brand)" }}>Sign in</Link> to see notifications.</div>
                  ) : notifs.items.length === 0 ? (
                    <div className="p-4 text-center text-xs" style={{ color: "var(--muted)" }}>You're all caught up.</div>
                  ) : (
                    notifs.items.map((n) => (
                      <button key={n.id} onClick={() => openItem(n)} className="flex w-full items-start gap-2 px-3 py-2.5 text-left" style={{ background: n.read ? "transparent" : "var(--panel-2)", borderBottom: "1px solid var(--line)" }}>
                        {!n.read && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--brand)" }} />}
                        <span className="text-xs" style={{ color: n.read ? "var(--muted)" : "var(--ink)" }}>{n.text}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {me === undefined ? (
            <span className="h-9 w-9 rounded-full" style={{ background: "var(--panel)", border: "1px solid var(--line)" }} aria-hidden />
          ) : me ? (
            <div className="flex items-center gap-2">
              <Link href={`/u/${me.handle}`} aria-label="Your profile" title={me.name || me.handle}>
                <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold" style={{ background: "var(--panel-2)", color: "var(--brand)", border: "2px solid var(--brand)" }}>{initial}</span>
              </Link>
              <button onClick={logout} className="hidden sm:inline-flex rounded-full px-3 py-1.5 text-xs font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--muted)" }}>Log out</button>
            </div>
          ) : (
            <Link href="/login" className="btn-brand inline-flex items-center rounded-full px-4 py-1.5 text-xs font-bold">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
