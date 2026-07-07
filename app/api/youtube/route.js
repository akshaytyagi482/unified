export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getYouTubeVideos } from "@/lib/youtubeApi";
import * as seed from "@/lib/seedData";
import { DEFAULT_YT_ID, ytThumb } from "@/lib/youtube";

function fallbackVideos(q) {
  const needle = String(q || "").toLowerCase();
  return seed.videos
    .map(seed.withChannel)
    .map((v) => {
      const youtubeId = v.youtubeId || DEFAULT_YT_ID;
      return { ...v, live: false, youtubeId, thumbnail: v.thumbnail || ytThumb(youtubeId) };
    })
    .filter((v) => !needle || (v.title || "").toLowerCase().includes(needle) || (v.channelName || "").toLowerCase().includes(needle))
    .slice(0, 12)
    .map((v) => ({
      slug: v.slug,
      title: v.title,
      youtubeId: v.youtubeId,
      thumbnail: v.thumbnail,
      channelName: v.channelName,
      channelHandle: v.channelHandle,
      views: v.views,
      description: v.description,
      publishedAt: v.publishedAt,
      durationSeconds: v.durationSeconds,
    }));
}

export async function GET(req) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim();
  const result = await getYouTubeVideos({ q });
  const videos = result.ok ? result.videos || [] : fallbackVideos(q);
  return Response.json({
    ok: result.ok,
    q,
    source: result.ok ? "youtube" : "fallback",
    error: result.error,
    missingKey: result.missingKey || false,
    videos,
  });
}
