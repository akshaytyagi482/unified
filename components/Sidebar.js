"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMessageUnread } from "@/lib/useMessageUnread";

const items = [
  { href: "/", label: "Home", icon: "M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/watch/aurora-from-orbit", label: "Watch", icon: "M4 5h16v14H4zM10 9l5 3-5 3z" },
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

      <div className="card mt-6 p-4">
        <div className="font-display text-sm font-bold">Import from YouTube</div>
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
          Bring your subscriptions and playlists across in one step.
        </p>
        <button className="btn-brand mt-3 w-full rounded-lg py-2 text-xs">
          Connect account
        </button>
      </div>
    </aside>
  );
}
