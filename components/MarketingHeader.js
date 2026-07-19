import Link from "next/link";
import { Play } from "lucide-react";

export default function MarketingHeader({ current = "" }) {
  return (
    <header className="wyt-header">
      <Link href="/welcome" className="flex items-center gap-2.5" aria-label="YouToo home">
        <span className="wyt-logo-mark"><Play size={15} fill="currentColor" /></span>
        <span className="font-display text-[22px] font-extrabold tracking-tight">You<span style={{ color: "var(--brand)" }}>too</span></span>
      </Link>
      <div className="flex items-center gap-2">
        {current !== "how" && <Link href="/watch-youtube-together" className="hidden rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex" style={{ color: "var(--ink)" }}>How it works</Link>}
        <Link href="/watch/aurora-from-orbit" className="btn-brand rounded-full px-4 py-2 text-xs">Start watching</Link>
      </div>
    </header>
  );
}
