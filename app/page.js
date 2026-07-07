import Link from "next/link";
import VideoGrid from "@/components/VideoGrid";
import { getVideos } from "@/lib/data";

// Re-render on each request so DB updates appear without a rebuild, while
// still allowing a static fallback when no DB is present.
export const dynamic = "force-dynamic";

const categories = ["All", "Science", "Food", "Outdoors", "Music", "Making", "Travel"];

export default async function HomePage() {
  const videos = await getVideos();
  const watchingNow = videos.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section
        className="relative overflow-hidden rounded-2xl px-6 py-8 md:px-9 md:py-10"
        style={{
          border: "1px solid var(--line-2)",
          background:
            "radial-gradient(700px 300px at 90% 0%, color-mix(in srgb, var(--brand) 16%, transparent), transparent), linear-gradient(180deg, var(--panel-2), var(--panel))",
        }}
      >
        <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: "var(--brand)" }}>
          The sequel to watching alone
        </span>
        <h1 className="mt-2 max-w-2xl font-display text-3xl font-extrabold leading-tight md:text-[40px]">
          Everything you watched. Now with everyone you watch it&nbsp;with.
        </h1>
        <p className="mt-3 max-w-xl text-sm" style={{ color: "var(--muted)" }}>
          Presence, watch parties, channel clubs, bounty boards and timestamp reactions —
          a friendship-first layer over the whole library.
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link href={videos[0] ? `/watch/${videos[0].slug}` : "/search"} className="btn-brand rounded-xl px-5 py-2.5 text-sm">
            Start watching
          </Link>
          <Link href="/clubs" className="rounded-xl px-5 py-2.5 text-sm font-semibold"
            style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>
            Explore clubs
          </Link>
        </div>
      </section>

      {/* Watching now with friends */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <span className="presence-dot presence-watching" />
          <h2 className="font-display text-lg font-bold">Watching now with friends</h2>
        </div>
        {watchingNow.length ? <VideoGrid videos={watchingNow} /> : <EmptyVideos />}
      </section>

      {/* Category chips */}
      <div className="flex flex-wrap gap-2">
        {categories.map((c, i) => (
          <span key={c} className="chip" data-active={i === 0 ? "true" : "false"}>
            {c}
          </span>
        ))}
      </div>

      {/* Main feed */}
      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Recommended</h2>
        {videos.length ? <VideoGrid videos={videos} /> : <EmptyVideos />}
      </section>
    </div>
  );
}

function EmptyVideos() {
  return (
    <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>
      No videos yet. Add `YOUTUBE_API_KEY` to load live YouTube videos.
    </div>
  );
}
