import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getRecentlyWatched } from "@/lib/data";
import ClearHistoryButton from "@/components/ClearHistoryButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Watch history", robots: { index: false } };

function progressPct(h) {
  if (!h.duration || !h.position) return 0;
  return Math.min(100, Math.round((h.position / h.duration) * 100));
}

export default async function HistoryPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fhistory");
  const history = await getRecentlyWatched(session.handle, 50);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Watch history</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Only you can see this. Videos resume where you left off.</p>
        </div>
        {history.length > 0 && <ClearHistoryButton />}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>Nothing here yet — watch something!</div>
      ) : (
        <div className="space-y-2">
          {history.map((h) => {
            const pct = progressPct(h);
            const resume = pct > 0 && pct < 95 ? `?t=${h.position}` : "";
            return (
              <Link key={h.slug + h.at} href={`/watch/${h.slug}${resume}`} className="card flex items-center gap-4 p-3 hover:bg-white/5">
                <div className="relative w-40 shrink-0 overflow-hidden rounded-lg" style={{ background: "var(--panel-3)" }}>
                  <div className="aspect-video w-full">
                    {h.thumbnail && <img src={h.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  </div>
                  {pct > 0 && <div className="absolute bottom-0 left-0 h-1" style={{ width: `${pct}%`, background: "var(--brand)" }} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-sm font-semibold">{h.title || h.slug}</div>
                  <div className="mt-1 font-mono text-[11px]" style={{ color: "var(--muted)" }}>
                    {h.at ? new Date(h.at).toLocaleString() : ""}{pct > 0 ? ` · ${pct}% watched` : ""}
                  </div>
                </div>
                {pct > 0 && pct < 95 && <span className="shrink-0 rounded-full px-3 py-1 text-[11px] font-bold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>Resume</span>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
