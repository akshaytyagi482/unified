"use client";

import { useEffect, useRef, useState } from "react";

const KEY = "youtoo-active-party";

export default function PartyDock() {
  const [party, setParty] = useState(null);
  const [minimized, setMinimized] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    try { const saved = sessionStorage.getItem(KEY); if (saved) setParty(JSON.parse(saved)); } catch {}
    const join = (event) => {
      const url = event.detail?.url;
      if (!url) return;
      const next = { url };
      setParty(next); setMinimized(false);
      try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    };
    window.addEventListener("youtoo:join-party", join);
    return () => window.removeEventListener("youtoo:join-party", join);
  }, []);

  useEffect(() => {
    if (!party || minimized) return;
    const collapse = (event) => { if (ref.current && !ref.current.contains(event.target)) setMinimized(true); };
    document.addEventListener("pointerdown", collapse);
    return () => document.removeEventListener("pointerdown", collapse);
  }, [party, minimized]);

  const leave = () => { setParty(null); try { sessionStorage.removeItem(KEY); } catch {} };
  if (!party) return null;
  if (minimized) return <button onClick={() => setMinimized(false)} className="fixed bottom-20 right-4 z-[60] rounded-full px-4 py-2 text-xs font-bold shadow-lg lg:bottom-5" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>Return to watch party</button>;
  const src = party.url + (party.url.includes("?") ? "&" : "?") + "embed=1";
  return <div ref={ref} className="fixed bottom-20 right-3 z-[60] w-[min(31rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl shadow-2xl lg:bottom-5" style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}>
    <div className="flex items-center gap-2 px-3 py-2"><span className="min-w-0 flex-1 truncate text-xs font-semibold">Watch party</span><button onClick={() => setMinimized(true)} className="text-xs" style={{ color: "var(--brand)" }}>Minimize</button><button onClick={leave} className="text-xs" style={{ color: "var(--coral)" }}>Leave</button></div>
    <iframe src={src} title="Watch party" className="h-64 w-full border-0" allow="autoplay; encrypted-media; picture-in-picture" />
  </div>;
}
