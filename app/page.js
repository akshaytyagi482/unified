import Link from "next/link";
import { Handshake, ThumbsUp } from "lucide-react";
import VideoGrid from "@/components/VideoGrid";
import HomeHero from "@/components/HomeHero";
import RecommendedRail from "@/components/RecommendedRail";
import PageViewTracker from "@/components/PageViewTracker";
import { enrichAchievementStats, getClubs, getFriendRecommendations, getFriendsWatching, getLikedByFriends, getRecentlyWatched, getSubscriptionFeed, getVideos } from "@/lib/data";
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
  const [videos, clubs, liveParties, friendsWatching, subFeed, friendRecs, myStats, recentlyWatched, likedByFriends] = await Promise.all([
    getVideos(),
    getClubs(),
    listPublicParties(),
    session ? getFriendsWatching(session.handle) : [],
    session ? getSubscriptionFeed(session.handle) : [],
    session ? getFriendRecommendations(session.handle) : [],
    session ? enrichAchievementStats({ handle: session.handle }) : null,
    session ? getRecentlyWatched(session.handle) : [],
    session ? getLikedByFriends(session.handle) : [],
  ]);
  const needsFriends = Boolean(session && myStats && (myStats.friendsCount || 0) === 0);

  const exactCategoryVideos = activeCat ? videos.filter((v) => categoryByKey(v.category)?.key === activeCat) : videos;
  // A popular YouTube feed cannot promise one result for every niche. Keep the
  // rail useful and label that state instead of presenting an empty filter.
  const categoryFallback = Boolean(activeCat && exactCategoryVideos.length === 0);
  const filtered = categoryFallback ? videos : exactCategoryVideos;
  const spotlight = friendsWatching;
  const watchNowHref = videos[0]?.slug
    ? `/watch/${encodeURIComponent(videos[0].slug)}`
    : "/search";
  const startWatchHref = videos[0]?.slug ? `${watchNowHref}?startParty=1` : "/search";

  return (
    <div className="home-page space-y-10">
      <PageViewTracker />
      <HomeHero startHref={watchNowHref} partyHref={startWatchHref} />
      {/* Compact welcome card — keep the dashboard and videos visible. */}
      <section
        className="card flex flex-wrap items-center gap-4 px-5 py-4 lg:hidden"
        style={{
          border: "1px solid var(--line-2)",
          background: "var(--panel)",
        }}
      >
        <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: "var(--brand)" }}>
          👋 New to YouToo?
        </span>
        <p className="font-display text-base font-bold">
          Learn how watch parties, communities, and friends work in under a minute.
        </p>
        <p className="hidden" style={{ color: "var(--muted)" }}>
          Presence, watch parties, communities, bounty boards and timestamp reactions —
          a friendship-first layer over the whole library.
        </p>
        <div className="ml-auto flex shrink-0 flex-wrap gap-2">
          <Link href={watchNowHref} className="btn-brand rounded-xl px-4 py-2 text-sm">Watch a video</Link>
          <Link href="/demo-room" className="rounded-xl px-4 py-2 text-sm font-semibold" style={{ border: "1px solid var(--line-2)" }}>Try the demo room</Link>
        </div>
      </section>

      {/* Public watch parties happening right now — instant "join in" */}
      <section id="recommended">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><h2 className="mb-0 home-section-title">Recommended for you</h2>{categoryFallback && <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>No fresh {categoryByKey(activeCat)?.label} picks right now — showing popular videos instead.</p>}</div>
          <div className="hidden flex-wrap gap-2 lg:flex">
            <Link href="/#recommended" className="chip" data-active={activeCat === "" ? "true" : "false"}>All</Link>
            {CATEGORIES.map((c) => <Link key={c.key} href={`/?cat=${c.key}#recommended`} className="chip" data-active={activeCat === c.key ? "true" : "false"}>{c.icon} {c.label}</Link>)}
          </div>
        </div>
        {filtered.length ? <RecommendedRail videos={filtered} /> : <div className="home-empty"><b>No videos yet.</b><span>Start watching videos to personalize your recommendations.</span></div>}
      </section>

      <section>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="home-section-title">Popular Communities</h2>
          <Link href="/communities" className="text-sm font-semibold" style={{ color: "var(--brand)" }}>View all</Link>
        </div>
        {clubs.length ? (
          <div className="home-club-grid">
            {clubs.slice(0, 4).map((club) => (
              <Link key={club.slug} href={`/communities/${club.slug}`} className="home-club-card">
                {club.banner ? <img src={club.banner} alt="" className="home-club-avatar" /> : <span className="home-club-avatar">{club.name?.[0] || "C"}</span>}
                <div><h3>{club.name}</h3><p>{club.description}</p><small>{Number(club.memberCount || 0) < 10 ? "New · join early" : `${Number(club.memberCount).toLocaleString()} members`}</small></div>
              </Link>
            ))}
          </div>
        ) : <div className="home-empty"><b>No communities yet.</b><span>Create the first community around your favorite topic.</span><Link href="/communities">Create a community</Link></div>}
      </section>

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
      {friendsWatching.length > 0 && <section>
        <div className="mb-3 flex items-center gap-2">
          <span className="presence-dot presence-watching" />
          <h2 className="font-display text-lg font-bold">Watching now with friends</h2>
        </div>
        <VideoGrid videos={spotlight} />
      </section>}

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
