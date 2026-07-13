"use client";
import { Play } from "lucide-react";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useMessageUnread } from "@/lib/useMessageUnread";

const items = [
  { href: "/", label: "Home", icon: "M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/parties", label: "Watch Parties", icon: "M4 5h16v14H4zM10 9l5 3-5 3z" },
  { href: "/subscriptions", label: "Subscriptions", icon: "M4 6h16M4 10h16M9 14l6 4-6 4z" },
  { href: "/liked", label: "Liked Videos", icon: "M7 10v11M3 10h4l4-7a2 2 0 0 1 2 2v5h6a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7" },
  { href: "/history", label: "History", icon: "M12 8v4l3 3M21 12a9 9 0 1 1-9-9c3.6 0 6.7 2.1 8.1 5.1" },
  { href: "/clubs", label: "Channel Clubs", icon: "M17 21v-2a4 4 0 0 0-3-3.87M9 21v-2a4 4 0 0 1 3-3.87M12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" },
  { href: "/bounties", label: "Bounty Board", icon: "M12 2 4 6v6c0 5 8 8 8 8s8-3 8-8V6z" },
  { href: "/messages", label: "Messages", icon: "M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" },
  { href: "/studio", label: "Creator Studio", icon: "M3 3h18v14H3zM8 21h8M12 17v4" },
  { href: "/achievements", label: "Achievements", icon: "M12 15a5 5 0 100-10 5 5 0 000 10zM8 13l-1 8 5-3 5 3-1-8" },
  { href: "/customize", label: "Customize", icon: "M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5" },
  { href: "/feedback", label: "Send feedback", icon: "M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2zM9 21h6M10 17v4M14 17v4" },
];

export default function Sidebar() {
  const path = usePathname();
  const messageUnread = useMessageUnread(path.startsWith("/messages"));
  const [me, setMe] = useState(null);
  const [playlists, setPlaylists] = useState([]);

  useEffect(() => {
    fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => {
      const u = d?.user || null;
      setMe(u);
      if (u?.handle) {
        fetch("/api/playlists", { credentials: "same-origin" }).then((r) => r.json()).then((p) => { if (p.ok) setPlaylists((p.playlists || []).slice(0, 4)); }).catch(() => {});
      }
    }).catch(() => {});
  }, []);

  return (
    <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-56 shrink-0 overflow-y-auto px-3 py-5 lg:block">
      <nav className="space-y-1">
        {items.map((it) => {
          const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors"
              style={{
                background: active ? "var(--panel-2)" : "transparent",
                color: active ? "var(--ink)" : "var(--muted)",
                border: active ? "1px solid var(--line-2)" : "1px solid transparent",
              }}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none"
                stroke={active ? "var(--brand)" : "currentColor"} strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <path d={it.icon} />
              </svg>
              <span className={active ? "font-semibold" : ""}>{it.label}</span>{it.href === "/messages" && messageUnread && <span className="ml-auto h-2 w-2 rounded-full" style={{ background: "var(--coral)" }} aria-label="Unread messages" />}
            </Link>
          );
        })}
      </nav>

      {me?.handle && playlists.length > 0 && (
        <div className="mt-6">
          <Link href={`/u/${me.handle}`} className="px-3 font-mono text-[11px] uppercase tracking-wide" style={{ color: "var(--muted)" }}>Playlists ›</Link>
          <div className="mt-2 space-y-1">
            {playlists.map((p) => (
              <Link key={p._id} href={`/u/${me.handle}`} className="flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs" style={{ color: "var(--muted)" }}>
                {p.videos?.[0]?.thumbnail
                  ? <img src={p.videos[0].thumbnail} alt="" className="h-6 w-10 shrink-0 rounded object-cover" />
                  : <span className="grid h-6 w-10 shrink-0 place-items-center rounded" style={{ background: "var(--panel-3)", color: "var(--muted)" }}><Play size={10} aria-hidden /></span>}
                <span className="truncate">{p.title}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
