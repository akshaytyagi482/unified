"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Maximize2, Minimize2, X, MessageSquare, ListMusic, Users } from "lucide-react";

const KEY = "youtoo-active-party";

/**
 * Active Party Panel — the right-side region for a live watch party. It is a
 * fixed overlay (z-50) that can be Maximized (z-70, wider, teal border) so it
 * slides OVER the Global Friends Drawer (z-40) instead of force-closing it.
 * The embedded watch page (?embed=1&tab=…) carries the real sync/chat/roster,
 * so the panel just exposes a single-tabbed control (Chat / Playlist / People)
 * plus maximize/restore. The party ends only on an explicit leave/kick.
 */
export default function PartyDock() {
  const router = useRouter();
  const pathname = usePathname();
  const [party, setParty] = useState(null);
  const [maximized, setMaximized] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState("chat");

  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const setForViewport = (event) => setCollapsed(event.matches);
    setCollapsed(media.matches);
    media.addEventListener?.("change", setForViewport);
    return () => media.removeEventListener?.("change", setForViewport);
  }, []);

  const partyPath = (() => { try { return party ? new URL(party.url, "http://x").pathname : null; } catch { return null; } })();
  const onPartyPage = Boolean(partyPath) && pathname === partyPath;

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      setParty(saved ? JSON.parse(saved) : null);
    } catch {}
  }, [pathname]);

  useEffect(() => {
    const join = (event) => {
      const url = event.detail?.url;
      if (!url) return;
      const next = { url };
      setParty(next);
      try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      try {
        const partyId = new URL(url, window.location.origin).searchParams.get("party");
        const guard = "youtoo-joined:" + partyId;
        if (partyId && !sessionStorage.getItem(guard)) {
          sessionStorage.setItem(guard, "1");
          fetch("/api/watch/progress", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ event: "party-joined" }) }).catch(() => {});
        }
      } catch {}
    };
    const onMessage = (e) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "youtoo:party-left") { setParty(null); setMaximized(false); try { sessionStorage.removeItem(KEY); } catch {} }
    };
    window.addEventListener("youtoo:join-party", join);
    window.addEventListener("message", onMessage);
    return () => { window.removeEventListener("youtoo:join-party", join); window.removeEventListener("message", onMessage); };
  }, []);

  const leave = () => { setParty(null); setMaximized(false); try { sessionStorage.removeItem(KEY); } catch {} };
  const openFull = () => {
    try {
      const u = new URL(party.url, window.location.origin);
      router.push(u.pathname + u.search);
    } catch {}
  };

  const embedSrc = (() => {
    if (!party) return null;
    try {
      const u = new URL(party.url, window.location.origin);
      u.searchParams.set("embed", "1");
      u.searchParams.set("tab", tab);
      return u.pathname + u.search;
    } catch { return null; }
  })();

  if (!party || onPartyPage || !embedSrc) return null;

  const TABS = [
    { key: "chat", label: "Chat", Icon: MessageSquare },
    { key: "playlist", label: "Playlist", Icon: ListMusic },
    { key: "people", label: "People", Icon: Users },
  ];

  return (
    <div className={`party-panel ${maximized ? "maximized" : "mini"} ${collapsed ? "is-collapsed" : ""}`} role="complementary" aria-label="Watch party" data-collapsed={collapsed}>
      <div className="party-panel-header flex items-center gap-2 px-3 py-2" style={{ borderBottom: collapsed ? "none" : "1px solid var(--line)" }}>
        <span className="presence-dot presence-watching" />
        <span className="min-w-0 flex-1 truncate text-xs font-semibold">Watch party</span>
        {!collapsed && <button onClick={() => setMaximized((v) => !v)} className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: "var(--brand)" }} title={maximized ? "Minimize" : "Maximize"}>
          {maximized ? <><Minimize2 size={13} aria-hidden /> Minimize</> : <><Maximize2 size={13} aria-hidden /> Maximize</>}
        </button>}
        {collapsed && <button onClick={() => setCollapsed(false)} className="text-xs font-semibold" style={{ color: "var(--brand)" }} aria-label="Expand watch party">Expand</button>}
        {!collapsed && <button onClick={openFull} className="text-xs font-semibold" style={{ color: "var(--brand)" }} title="Open full page">Full page</button>}
        {!collapsed && <button onClick={() => setCollapsed(true)} className="text-xs font-semibold" style={{ color: "var(--muted)" }} aria-label="Collapse watch party">Collapse</button>}
        <button onClick={leave} className="text-xs font-semibold" style={{ color: "var(--coral)" }} title="Leave party"><X size={14} aria-hidden /></button>
      </div>

      <div className="party-tabbar">
        {TABS.map((t) => {
          const Icon = t.Icon;
          return (
            <button key={t.key} className="party-tab" data-active={tab === t.key ? "true" : "false"} onClick={() => setTab(t.key)} title={t.label}>
              <Icon size={16} aria-hidden />
            </button>
          );
        })}
        <button onClick={() => setMaximized((v) => !v)} className="grid place-items-center px-2" style={{ color: "var(--muted)" }} title={maximized ? "Minimize panel" : "Maximize panel"}>
          {maximized ? <ChevronDown size={16} aria-hidden /> : <ChevronUp size={16} aria-hidden />}
        </button>
      </div>

      <iframe
        src={embedSrc}
        title="Watch party"
        className="h-full w-full flex-1 border-0 bg-black"
        allow="autoplay; encrypted-media; picture-in-picture; camera; microphone"
        allowFullScreen
      />
    </div>
  );
}
