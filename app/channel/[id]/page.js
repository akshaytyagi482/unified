import { notFound } from "next/navigation";
import VideoGrid from "@/components/VideoGrid";
import { getYouTubeChannel, getYouTubeVideos } from "@/lib/youtubeApi";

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
  return { title: channel.title, description: channel.description || `Watch ${channel.title} on YouToo.` };
}

export default async function ChannelPage({ params }) {
  const { id } = await params;
  const channel = await getYouTubeChannel(id);
  if (!channel) notFound();
  const result = await getYouTubeVideos({ channelId: id, maxResults: 12 });

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {channel.channelAvatar ? (
          <img src={channel.channelAvatar} alt="" className="h-24 w-24 rounded-full object-cover" style={{ border: "3px solid var(--brand)" }} />
        ) : (
          <span className="grid h-24 w-24 place-items-center rounded-full text-3xl font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)", border: "3px solid var(--brand)" }}>{channel.title.charAt(0).toUpperCase()}</span>
        )}
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-extrabold">{channel.title}</h1>
          <div className="mt-1 font-mono text-xs" style={{ color: "var(--muted)" }}>{fmt(channel.subscriberCount)} subscribers</div>
          {channel.description && <p className="mt-3 max-w-3xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{channel.description}</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Videos</h2>
        {result.videos?.length ? (
          <VideoGrid videos={result.videos} />
        ) : (
          <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>
            No videos available right now.
          </div>
        )}
      </section>
    </div>
  );
}
