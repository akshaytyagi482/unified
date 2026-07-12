import Link from "next/link";
import VideoGrid from "@/components/VideoGrid";
import { enrichAchievementStats, getFriendRecommendations, getFriendsWatching, getSubscriptionFeed, getVideos } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { CATEGORIES, categoryByKey } from "@/lib/categories";

// Re-render on each request so DB updates appear without a rebuild, while
// still allowing a static fallback when no DB is present.
export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }) {
  const sp = await searchParams;
  const activeCat = categoryByKey(typeof sp?.cat === "string" ? sp.cat : "")?.key || "";

  const session = await getSession();
  const [videos, friendsWatching, subFeed, friendRecs, myStats] = await Promise.all([
    getVideos(),
    session ? getFriendsWatching(session.handle) : [],
    session ? getSubscriptionFeed(session.handle) : [],
    session ? getFriendRecommendations(session.handle) : [],
    session ? enrichAchievementStats({ handle: session.handle }) : null,
  ]);
  const needsFriends = Boolean(session && myStats && (myStats.friendsCount || 0) === 0);

  const filtered = activeCat ? videos.filter((v) => categoryByKey(v.category)?.key === activeCat) : videos;
  const spotlight = friendsWatching.length ? friendsWatching : videos.slice(0, 4);
  const spotlightTitle = friendsWatching.length ? "Watching now with friends" : "Popular on YouToo";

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

      {/* Onboarding — the whole platform is friendship-first, so point there */}
      {needsFriends && (
        <section className="card flex flex-wrap items-center gap-4 p-5">
          <span className="text-3xl" aria-hidden>🤝</span>
          <div className="min-w-0 flex-1">
            <div className="font-display text-base font-bold">YouToo is better with friends</div>
            <p className="mt-0.5 text-sm" style={{ color: "var(--muted)" }}>
              Add someone and you&apos;ll see when they&apos;re online, what they&apos;re watching, and join their watch parties in one tap.
            </p>
          </div>
          <Link href="/friends" className="btn-brand shrink-0 rounded-xl px-5 py-2.5 text-sm">Find friends</Link>
        </section>
      )}

      {/* Watching now with friends — real presence, honest fallback */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          {friendsWatching.length > 0 && <span className="presence-dot presence-watching" />}
          <h2 className="font-display text-lg font-bold">{spotlightTitle}</h2>
        </div>
        {spotlight.length ? <VideoGrid videos={spotlight} /> : <EmptyVideos />}
      </section>

      {/* From your subscriptions */}
      {subFeed.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">From your subscriptions</h2>
          <VideoGrid videos={subFeed} />
        </section>
      )}

      {/* Channels your friends follow that you don't (yet) */}
      {friendRecs.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Popular with your friends</h2>
          <VideoGrid videos={friendRecs} />
        </section>
      )}

      {/* Category chips — real filters */}
      <div className="flex flex-wrap gap-2">
        <Link href="/" className="chip" data-active={activeCat === "" ? "true" : "false"}>All</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.key} href={`/?cat=${c.key}`} className="chip" data-active={activeCat === c.key ? "true" : "false"}>
            {c.icon} {c.label}
          </Link>
        ))}
      </div>

      {/* Main feed */}
      <section>
        <h2 className="mb-3 font-display text-lg font-bold">
          {activeCat ? categoryByKey(activeCat).label : "Recommended"}
        </h2>
        {filtered.length ? <VideoGrid videos={filtered} /> : (
          activeCat
            ? <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>Nothing in {categoryByKey(activeCat).label} yet. <Link href="/" style={{ color: "var(--brand)" }}>Show everything</Link></div>
            : <EmptyVideos />
        )}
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
