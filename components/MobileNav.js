"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useMessageUnread } from "@/lib/useMessageUnread";
import { PartyPopper, Users, Target, Tv, ThumbsUp, History, Trophy, Clapperboard, Palette, MessageSquare } from "lucide-react";

const items = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search" },
  { href: "/friends", label: "Friends" },
  { href: "/messages", label: "Chat" },
];

// Everything else lives in the More sheet — mobile gets the full site.
const MORE = [
  { href: "/parties", label: "Watch Parties", icon: PartyPopper },
  { href: "/communities", label: "Communities", icon: Users },
  { href: "/bounties", label: "Bounty Board", icon: Target },
  { href: "/subscriptions", label: "Subscriptions", icon: Tv },
  { href: "/liked", label: "Liked Videos", icon: ThumbsUp },
  { href: "/history", label: "History", icon: History },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/studio", label: "Creator Studio", icon: Clapperboard },
  { href: "/customize", label: "Customize", icon: Palette },
  { href: "/feedback", label: "Feedback", icon: MessageSquare },
];

function Icon({ href, active }) {
  const stroke = active ? "var(--brand)" : "currentColor";
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  if (href === "/") return <svg {...p}><path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>;
  if (href === "/search") return <svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
  if (href === "/messages") return <svg {...p}><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
  if (href === "/friends") return <svg {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></svg>;
  // "more" grid icon
  return <svg {...p}><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>;
}

export default function MobileNav() {
  const path = usePathname();
  const messageUnread = useMessageUnread(path.startsWith("/messages"));
  const [moreOpen, setMoreOpen] = useState(false);

  // Close the sheet whenever the route changes.
  useEffect(() => { setMoreOpen(false); }, [path]);

  const moreActive = MORE.some((m) => path.startsWith(m.href));

  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-[55] lg:hidden" onClick={() => setMoreOpen(false)}>
          <div className="absolute inset-0" style={{ background: "rgba(0,0,0,.5)" }} />
          <div
            className="pb-safe absolute inset-x-0 bottom-14 rounded-t-2xl p-4"
            style={{ background: "var(--panel)", borderTop: "1px solid var(--line-2)" }}
            onClick={(e) => e.stopPropagation()}
            role="menu"
            aria-label="More destinations"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full" style={{ background: "var(--line-2)" }} />
            <div className="grid grid-cols-4 gap-3">
              {MORE.map((m) => {
                const active = path.startsWith(m.href);
                return (
                  <Link key={m.href} href={m.href} className="flex flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center" style={{ background: active ? "var(--panel-2)" : "var(--panel-3)", border: active ? "1px solid var(--brand)" : "1px solid transparent" }}>
                    <m.icon size={20} aria-hidden style={{ color: active ? "var(--brand)" : "var(--ink)" }} />
                    <span className="text-[10px] font-medium leading-tight" style={{ color: active ? "var(--brand)" : "var(--ink)" }}>{m.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-[56] grid grid-cols-5 lg:hidden" style={{ background: "color-mix(in srgb, var(--bg) 92%, transparent)", borderTop: "1px solid var(--line)", backdropFilter: "blur(10px)" }}>
        {items.map((it) => {
          const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
          return (
            <Link key={it.href} href={it.href} prefetch={it.href === "/search" ? false : undefined} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium" style={{ color: active ? "var(--brand)" : "var(--muted)" }}>
              <span className="relative"><Icon href={it.href} active={active} />{it.href === "/messages" && messageUnread && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full" style={{ background: "var(--coral)" }} aria-label="Unread messages" />}</span>
              {it.label}
            </Link>
          );
        })}
        <button onClick={() => setMoreOpen((v) => !v)} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium" style={{ color: moreOpen || moreActive ? "var(--brand)" : "var(--muted)" }} aria-expanded={moreOpen} aria-label="More destinations">
          <Icon href="more" active={moreOpen || moreActive} />
          More
        </button>
      </nav>
    </>
  );
}
