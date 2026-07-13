import Link from "next/link";
import { Handshake, ThumbsUp } from "lucide-react";
import VideoGrid from "@/components/VideoGrid";
import { enrichAchievementStats, getFriendRecommendations, getFriendsWatching, getLikedByFriends, getRecentlyWatched, getSubscriptionFeed, getVideos } from "@/lib/data";
import { listPublicParties } from "@/lib/redis";
import { getSession } from "@/lib/auth";
import { CATEGORIES, categoryByKey } from "@/lib/categories";

// Re-render on each request so DB updates appear without a rebuild, while
// still allowing a static fallback when no DB is present.
export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }) {
  const sp = await searchParams;
  const activeCat = categoryByKey(typeof sp?.cat === "string" ? sp.cat : "")?.key || "";

  const session = await getSession();
  const [videos, liveParties, friendsWatching, subFeed, friendRecs, myStats, recentlyWatched, likedByFriends] = await Promise.all([
    getVideos(),
    listPublicParties(),
    session ? getFriendsWatching(session.handle) : [],
    session ? getSubscriptionFeed(session.handle) : [],
    session ? getFriendRecommendations(session.handle) : [],
    session ? enrichAchievementStats({ handle: session.handle }) : null,
    session ? getRecentlyWatched(session.handle) : [],
    session ? getLikedByFriends(session.handle) : [],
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

      {/* Public watch parties happening right now — instant "join in" */}
      {liveParties.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <span className="presence-dot presence-watching" />
            <h2 className="font-display text-lg font-bold">Watch parties live now</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {liveParties.map((p) => (
              <Link key={p.partyId} href={`/watch/${p.slug}?party=${encodeURIComponent(p.partyId)}`} className="group overflow-hidden rounded-xl2" style={{ border: "1px solid var(--line-2)" }}>
                <div className="relative aspect-video w-full" style={{ background: "var(--panel-3)" }}>
                  {p.thumbnail && <img src={p.thumbnail} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                  <span className="absolute left-2 top-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>party</span>
                  <span className="absolute bottom-2 right-2 rounded px-1.5 py-0.5 font-mono text-[11px]" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}>{p.members} watching</span>
                </div>
                <div className="p-3">
                  <div className="truncate text-sm font-semibold">{p.title || "Watch party"}</div>
                  <div className="mt-0.5 flex items-center justify-between">
                    <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>host @{p.hostHandle}</span>
                    <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>Join</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Onboarding — the whole platform is friendship-first, so point there */}
      {needsFriends && (
        <section className="card flex flex-wrap items-center gap-4 p-5">
          <span aria-hidden style={{ color: "var(--brand)" }}><Handshake size={32} /></span>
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

      {/* Continue watching — resumes where you left off */}
      {recentlyWatched.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Continue watching</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {recentlyWatched.map((h) => {
              const pct = h.duration && h.position ? Math.min(100, Math.round((h.position / h.duration) * 100)) : 0;
              const resume = pct > 0 && pct < 95 ? `?t=${h.position}` : "";
              return (
                <Link key={h.slug + h.at} href={`/watch/${h.slug}${resume}`} className="group w-44 shrink-0">
                  <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
                    <div className="relative aspect-video w-full" style={{ background: "var(--panel-3)" }}>
                      {h.thumbnail && <img src={h.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                      {pct > 0 && <span className="absolute bottom-1.5 right-1.5 rounded px-1.5 py-0.5 font-mono text-[10px]" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}>{pct}%</span>}
                      {pct > 0 && <div className="absolute bottom-0 left-0 h-1" style={{ width: `${pct}%`, background: "var(--brand)" }} />}
                    </div>
                  </div>
                  <div className="mt-1.5 line-clamp-2 text-xs font-semibold">{h.title || h.slug}</div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* From your subscriptions */}
      {subFeed.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">From your subscriptions</h2>
          <VideoGrid videos={subFeed} />
        </section>
      )}

      {/* Videos your friends actually liked */}
      {likedByFriends.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Liked by your friends</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {likedByFriends.map((v) => (
              <Link key={v.slug} href={`/watch/${v.slug}`} className="group w-44 shrink-0">
                <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
                  <div className="relative aspect-video w-full" style={{ background: "var(--panel-3)" }}>
                    {v.thumbnail && <img src={v.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                    <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px]" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}><ThumbsUp size={10} aria-hidden /> {v.likedByFriends.length}</span>
                  </div>
                </div>
                <div className="mt-1.5 line-clamp-2 text-xs font-semibold">{v.title}</div>
                <div className="truncate font-mono text-[10px]" style={{ color: "var(--muted)" }}>liked by @{v.likedByFriends[0]}{v.likedByFriends.length > 1 ? ` +${v.likedByFriends.length - 1}` : ""}</div>
              </Link>
            ))}
          </div>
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
