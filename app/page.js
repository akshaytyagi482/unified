import { SponsorSlot, SponsoredOffers } from "@/components/Sponsors";
import Link from "next/link";
import { ArrowUpRight, Radio, ThumbsUp, Users } from "lucide-react";
import VideoGrid from "@/components/VideoGrid";
import HomeHero from "@/components/HomeHero";
import RecommendedRail from "@/components/RecommendedRail";
import PageViewTracker from "@/components/PageViewTracker";
import { enrichAchievementStats, getClubs, getFriendRecommendations, getFriendsOnline, getLikedByFriends, getRecentlyWatched, getSubscriptionFeed, getVideos } from "@/lib/data";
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
  const [videos, clubs, liveParties, friendsOnline, subFeed, friendRecs, myStats, recentlyWatched, likedByFriends] = await Promise.all([
    getVideos(),
    getClubs(),
    listPublicParties(),
    session ? getFriendsOnline(session.handle) : [],
    session ? getSubscriptionFeed(session.handle) : [],
    session ? getFriendRecommendations(session.handle) : [],
    session ? enrichAchievementStats({ handle: session.handle }) : null,
    session ? getRecentlyWatched(session.handle) : [],
    session ? getLikedByFriends(session.handle) : [],
  ]);
  const exactCategoryVideos = activeCat ? videos.filter((v) => categoryByKey(v.category)?.key === activeCat) : videos;
  // A popular YouTube feed cannot promise one result for every niche. Keep the
  // rail useful and label that state instead of presenting an empty filter.
  const categoryFallback = Boolean(activeCat && exactCategoryVideos.length === 0);
  const heroVideoSlug = session && recentlyWatched[0]?.slug ? recentlyWatched[0].slug : videos[0]?.slug;
  const alreadyFeatured = new Set([
    heroVideoSlug,
    ...(session ? recentlyWatched.map((item) => item.slug) : []),
  ].filter(Boolean));
  const filtered = (categoryFallback ? videos : exactCategoryVideos).filter((video) => !alreadyFeatured.has(video.slug));
  const partyVideo = session && recentlyWatched[0]?.slug ? recentlyWatched[0] : videos[0];
  const startWatchHref = partyVideo?.slug
    ? `/watch/${encodeURIComponent(partyVideo.slug)}?startParty=1${partyVideo.position ? `&t=${Math.floor(partyVideo.position)}` : ""}`
    : "/search";

  return (
    <div className="home-page space-y-10">
      <PageViewTracker />
      <header className="home-dashboard-heading">
        <p className="home-actions-kicker">{session ? "Your YouToo" : "YouToo"}</p>
        <h1>{session ? `Welcome back, ${session.name || session.handle}` : "Find something to watch"}</h1>
        <p>{session ? "Pick up where you left off or see who’s around." : "Watch on your own, or bring friends into the room."}</p>
      </header>

      {(session || liveParties.length > 0) && (
        <section className="home-happening" aria-labelledby="home-happening-title">
          <div className="home-happening-heading">
            <h2 id="home-happening-title"><Radio size={18} aria-hidden="true" /> Happening now</h2>
            <span>{friendsOnline.length || liveParties.length ? "Live activity" : "Your watch circle"}</span>
          </div>
          <div className="home-now-items">
            {friendsOnline.slice(0, 4).map((person) => {
              const watching = Boolean(person.watching);
              const href = watching
                ? `/watch/${encodeURIComponent(person.watching)}${person.party ? `?party=${encodeURIComponent(person.party)}` : ""}`
                : `/u/${encodeURIComponent(person.handle)}`;
              return (
                <Link key={`friend-${person.handle}`} href={href} className="home-now-person">
                  <span className={`presence-dot presence-${person.presence || "online"}`} />
                  <span className="home-now-copy"><b>{person.name || `@${person.handle}`}</b><small>{person.presence === "watching" ? (person.party ? "In a party · Join" : "Watching · Watch together") : person.presence === "idle" ? "Away · View profile" : "Online · View profile"}</small></span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              );
            })}
            {liveParties.slice(0, 3).map((party) => (
              <Link key={`party-${party.partyId}`} href={`/watch/${encodeURIComponent(party.slug)}?party=${encodeURIComponent(party.partyId)}`} className="home-now-party">
                {party.thumbnail ? <img src={party.thumbnail} alt="" /> : <span className="home-now-party-icon"><Users size={18} aria-hidden="true" /></span>}
                <span className="home-now-copy"><b>{party.title || "Watch party"}</b><small>{party.members} watching · Join room</small></span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            ))}
            {session && friendsOnline.length === 0 && liveParties.length === 0 && (
              <div className="home-now-empty">
                <div><b>No friends or public rooms are active right now.</b><p>Invite someone to watch with you, or start a room and share its link.</p></div>
                <div className="home-now-actions">
                  <Link href="/friends" className="home-now-cta">Invite a friend</Link>
                  <Link href={startWatchHref} className="home-now-cta home-now-cta-secondary">{partyVideo?.slug ? "Start a room" : "Find a video"}</Link>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {session && recentlyWatched.length > 0 && (
        <section aria-labelledby="continue-watching-title">
          <div className="home-section-heading">
            <h2 id="continue-watching-title" className="home-section-title">Continue watching</h2>
            <Link href="/history" className="home-section-link">Full history <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
          <div className="home-history-grid">
            {recentlyWatched.slice(0, 3).map((historyItem) => {
              const pct = historyItem.duration && historyItem.position ? Math.min(100, Math.round((historyItem.position / historyItem.duration) * 100)) : 0;
              const encodedSlug = encodeURIComponent(historyItem.slug);
              const resumeQuery = historyItem.position > 0 && pct < 95 ? `?t=${Math.floor(historyItem.position)}` : "";
              const partyQuery = `?startParty=1${historyItem.position > 0 && pct < 95 ? `&t=${Math.floor(historyItem.position)}` : ""}`;
              return (
                <article className="home-history-card" key={`${historyItem.slug}-${historyItem.at}`}>
                  <Link href={`/watch/${encodedSlug}${resumeQuery}`} className="home-history-thumb" aria-label={`Continue watching ${historyItem.title || historyItem.slug}`}>
                    {historyItem.thumbnail && <img src={historyItem.thumbnail} alt="" loading="lazy" />}
                    {pct > 0 && <span className="home-history-progress-label">{pct}% watched</span>}
                    {pct > 0 && <span className="home-history-progress" style={{ width: `${pct}%` }} />}
                  </Link>
                  <div className="home-history-info">
                    <Link href={`/watch/${encodedSlug}${resumeQuery}`} className="home-history-title">{historyItem.title || historyItem.slug}</Link>
                    <Link href={`/watch/${encodedSlug}${partyQuery}`} className="home-history-party"><Users size={14} aria-hidden="true" /> Watch together</Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <HomeHero videos={videos.slice(0, 1)} recentlyWatched={recentlyWatched.slice(0, 1)} isSignedIn={Boolean(session)} friendsCount={myStats?.friendsCount || 0} clubs={clubs.slice(0, 1)} partyHref={startWatchHref} />

      <SponsorSlot />

      {/* Browse videos without repeating the video shown in the lead action card. */}
      <section id="recommended">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><h2 className="mb-0 home-section-title">Recommended for you</h2>{categoryFallback && <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>No fresh {categoryByKey(activeCat)?.label} picks right now — showing popular videos instead.</p>}</div>
          <div className="hidden flex-wrap gap-2 lg:flex">
            <Link href="/#recommended" className="chip" data-active={activeCat === "" ? "true" : "false"}>All</Link>
            {CATEGORIES.map((c) => <Link key={c.key} href={`/?cat=${c.key}#recommended`} className="chip" data-active={activeCat === c.key ? "true" : "false"}>{c.icon} {c.label}</Link>)}
          </div>
        </div>
        {filtered.length ? <RecommendedRail videos={filtered} /> : <div className="home-empty"><b>You’ve reached the end of these picks.</b><span>Search YouTube for another topic or creator.</span><Link href="/search" prefetch={false}>Search videos</Link></div>}
      </section>

      <section>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="home-section-title">{clubs.length === 1 ? "A community to explore" : "Popular communities"}</h2>
          <Link href="/communities" className="home-section-link">{clubs.length === 1 ? "Start your own" : "View all"} <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
        {clubs.length ? (
          <div className="home-club-grid">
            {clubs.slice(0, 4).map((club) => (
              <Link key={club.slug} href={`/communities/${club.slug}`} className="home-club-card">
                {club.banner ? <img src={club.banner} alt="" className="home-club-avatar" /> : <span className="home-club-avatar">{club.name?.[0] || "C"}</span>}
                <div><h3>{club.name}</h3><p>{communityDescription(club.description)}</p><small>{Number(club.memberCount || 0) < 10 ? "Getting started" : `${Number(club.memberCount).toLocaleString()} members`}</small></div>
              </Link>
            ))}
          </div>
        ) : <div className="home-empty"><b>No communities yet.</b><span>Create the first community around your favorite topic.</span><Link href="/communities">Create a community</Link></div>}
      </section>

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

      <SponsoredOffers />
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

function communityDescription(description) {
  const text = String(description || "").trim();
  if (/first channel club on this page/i.test(text)) {
    return "A place for YouToo viewers to share videos and talk about what they’re watching.";
  }
  return text || "A place to share videos and talk with people who enjoy the same things.";
}
