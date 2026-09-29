import { notFound } from "next/navigation";
import { getYouTubeChannel, getYouTubeVideos } from "@/lib/youtubeApi";
import ChannelSubscribeButton from "@/components/ChannelSubscribeButton";
import ChannelVideos from "@/components/ChannelVideos";
import ChannelViewTracker from "@/components/ChannelViewTracker";
import { SITE_URL, hasSearchUsefulDescription, toMetaDescription, toMetaTitle } from "@/lib/seo";

export const dynamic = "force-dynamic";

function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n || 0);
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const channel = await getYouTubeChannel(id);
  if (!channel) return { title: "Channel not found" };
  const description = toMetaDescription(
    channel.description,
    `Watch videos from ${channel.title} on YouToo and explore the channel’s latest uploads.`
  );
  return {
    title: toMetaTitle(`${channel.title} videos`, 48),
    description,
    alternates: { canonical: `/channel/${id}` },
    robots: { index: hasSearchUsefulDescription(channel.description), follow: true },
    openGraph: {
      type: "profile",
      title: toMetaTitle(channel.title, 58),
      description,
      url: `${SITE_URL}/channel/${id}`,
      ...(channel.channelAvatar ? { images: [{ url: channel.channelAvatar }] } : {}),
    },
  };
}

export default async function ChannelPage({ params }) {
  const { id } = await params;
  const channel = await getYouTubeChannel(id);
  if (!channel) notFound();
  const initial = await getYouTubeVideos({ channelId: id, maxResults: 10 });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        mainEntity: {
          "@type": "Person",
          name: channel.title,
          description: channel.description || undefined,
          ...(channel.channelAvatar ? { image: channel.channelAvatar } : {}),
          interactionStatistic: {
            "@type": "InteractionCounter",
            interactionType: { "@type": "FollowAction" },
            userInteractionCount: channel.subscriberCount || 0,
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "YouToo", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: channel.title, item: `${SITE_URL}/channel/${id}` },
        ],
      },
    ],
  };

  return (
    <div className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center" style={{ background: "linear-gradient(145deg, var(--panel-2), var(--panel))", border: "1px solid var(--line)" }}>
        {channel.channelAvatar ? (
          <img src={channel.channelAvatar} alt="" className="h-24 w-24 rounded-full object-cover" style={{ border: "3px solid var(--brand)" }} />
        ) : (
          <span className="grid h-24 w-24 place-items-center rounded-full text-3xl font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)", border: "3px solid var(--brand)" }}>{channel.title.charAt(0).toUpperCase()}</span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-extrabold">{channel.title}</h1>
          <div className="mt-1 font-mono text-xs" style={{ color: "var(--muted)" }}>{fmt(channel.subscriberCount)} subscribers</div>
          {channel.description && <p className="mt-3 max-w-3xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{channel.description}</p>}
        </div>
      <ChannelSubscribeButton
        channelId={id}
        channelTitle={channel.title}
        channelAvatar={channel.channelAvatar}
        subscriberCount={channel.subscriberCount}
      />
      <ChannelViewTracker channelId={id} channelTitle={channel.title} subscriberCount={channel.subscriberCount} />
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Videos</h2>
        <ChannelVideos
          channelId={id}
          initialVideos={initial.videos || []}
          initialToken={initial.nextPageToken || null}
        />
      </section>
    </div>
  );
}
