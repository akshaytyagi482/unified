"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMessageUnread } from "@/lib/useMessageUnread";

const items = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search" },
  { href: "/clubs", label: "Clubs" },
  { href: "/friends", label: "Friends" },
  { href: "/messages", label: "Chat" },
  { href: "/studio", label: "Studio" },
];

function Icon({ href, active }) {
  const stroke = active ? "var(--brand)" : "currentColor";
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  if (href === "/") return <svg {...p}><path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>;
  if (href === "/search") return <svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
  if (href === "/clubs") return <svg {...p}><path d="M17 21v-2a4 4 0 0 0-3-3.87M9 21v-2a4 4 0 0 1 3-3.87M12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" /></svg>;
  if (href === "/messages") return <svg {...p}><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
  if (href === "/friends") return <svg {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></svg>;
  return <svg {...p}><path d="M3 3h18v14H3zM8 21h8M12 17v4" /></svg>;
}

export default function MobileNav() {
  const path = usePathname();
  const messageUnread = useMessageUnread(path.startsWith("/messages"));
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 lg:hidden" style={{ background: "color-mix(in srgb, var(--bg) 92%, transparent)", borderTop: "1px solid var(--line)", backdropFilter: "blur(10px)" }}>
      {items.map((it) => {
        const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium" style={{ color: active ? "var(--brand)" : "var(--muted)" }}>
            <span className="relative"><Icon href={it.href} active={active} />{it.href === "/messages" && messageUnread && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full" style={{ background: "var(--coral)" }} aria-label="Unread messages" />}</span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
