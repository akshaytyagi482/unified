import { notFound } from "next/navigation";
import WatchPlayer from "@/components/WatchPlayer";
import VideoCard from "@/components/VideoCard";
import Comments from "@/components/Comments";
import { bumpViews, getVideoBySlug, getVideos } from "@/lib/data";
import { SITE_URL, hasSearchUsefulDescription, toMetaDescription, toMetaTitle } from "@/lib/seo";

export const dynamic = "force-dynamic";

// Per-video SEO. Title/description/OG image all derive from the record.
export async function generateMetadata({ params }) {
  const { id } = await params;
  const video = await getVideoBySlug(id);
  if (!video) return { title: "Video not found" };
  const title = toMetaTitle(video.title, 48);
  const description = toMetaDescription(
    video.description,
    `Watch ${video.title} on YouToo and explore more videos with friends.`
  );
  return {
    title,
    description,
    alternates: { canonical: `/watch/${video.slug}` },
    robots: { index: hasSearchUsefulDescription(video.description), follow: true },
    openGraph: {
      type: "video.other",
      title,
      description,
      url: `${SITE_URL}/watch/${video.slug}`,
      images: [{ url: video.thumbnail, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: video.title,
      images: [video.thumbnail],
    },
  };
}

export default async function WatchPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const party = typeof sp?.party === "string" ? sp.party : "";
  const startParty = sp?.startParty === "1";
  const embed = sp?.embed === "1";
  const startAt = Math.max(0, parseInt(sp?.t, 10) || 0);
  const tab = typeof sp?.tab === "string" && ["chat", "playlist", "people"].includes(sp.tab) ? sp.tab : "chat";
  const [video, all] = await Promise.all([getVideoBySlug(id), getVideos()]);
  if (!video) notFound();
  if (!embed) bumpViews(id).catch(() => {});

  const upNext = all.filter((v) => v.slug !== video.slug).slice(0, 4);

  // Schema.org VideoObject + breadcrumbs — rich results eligibility.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoObject",
        name: video.title,
        description: video.description || video.title,
        thumbnailUrl: [video.thumbnail],
        uploadDate: video.publishedAt || new Date().toISOString(),
        duration: `PT${Math.floor((video.durationSeconds || 0) / 60)}M${(video.durationSeconds || 0) % 60}S`,
        contentUrl: `${SITE_URL}/watch/${video.slug}`,
        embedUrl: video.youtubeId ? `https://www.youtube.com/embed/${video.youtubeId}` : undefined,
        ...(video.category ? { genre: video.category } : {}),
        ...(video.channelName
          ? { author: { "@type": "Person", name: video.channelName, ...(video.channelId ? { url: `${SITE_URL}/channel/${video.channelId}` } : {}) } }
          : {}),
        interactionStatistic: {
          "@type": "InteractionCounter",
          interactionType: { "@type": "WatchAction" },
          userInteractionCount: video.views || 0,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "YouToo", item: SITE_URL },
          ...(video.channelId
            ? [{ "@type": "ListItem", position: 2, name: video.channelName || "Channel", item: `${SITE_URL}/channel/${video.channelId}` }]
            : []),
          { "@type": "ListItem", position: video.channelId ? 3 : 2, name: video.title, item: `${SITE_URL}/watch/${video.slug}` },
        ],
      },
    ],
  };

  if (embed) return <WatchPlayer video={video} initialParty={party} startParty={startParty} startAt={startAt} tab={tab} nextVideo={upNext[0] || null} />;

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WatchPlayer video={video} initialParty={party} startParty={startParty} startAt={startAt} nextVideo={upNext[0] || null} />

      <Comments slug={video.slug} />

      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Up next</h2>
        <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
          {upNext.map((v) => (
            <VideoCard key={v.slug} video={v} />
          ))}
        </div>
      </section>
    </div>
  );
}
