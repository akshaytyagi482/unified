export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getYouTubeVideos, searchYouTubeChannels } from "@/lib/youtubeApi";

export async function GET(req) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();
  const type = url.searchParams.get("type") === "channel" ? "channel" : "video";
  const pageToken = (url.searchParams.get("pageToken") || "").trim();
  const channelId = (url.searchParams.get("channelId") || "").trim();
  const order = (url.searchParams.get("order") || "").trim();

  const result = type === "channel"
    ? await searchYouTubeChannels({ q, pageToken })
    : await getYouTubeVideos({ q, pageToken, channelId, order });

  return Response.json({
    ok: result.ok,
    q,
    type,
    source: result.ok ? "youtube" : "empty",
    error: result.error,
    missingKey: result.missingKey || false,
    nextPageToken: result.nextPageToken || null,
    videos: result.videos || [],
    channels: result.channels || [],
  });
}
