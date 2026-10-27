export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getYouTubeEmbeddability } from "@/lib/youtubeApi";
import { rateLimit } from "@/lib/redis";
import { getClientIp } from "@/lib/request";
import { parseYouTubeId } from "@/lib/youtube";

export async function GET(request) {
  const youtubeId = parseYouTubeId(new URL(request.url).searchParams.get("videoId"));
  if (!youtubeId) return Response.json({ ok: false, error: "A valid YouTube video ID is required." }, { status: 400 });

  const limit = await rateLimit(`embed-check:${getClientIp(request)}`, 20, 60);
  if (!limit.allowed) return Response.json({ ok: false, error: "Too many checks. Try again shortly." }, { status: 429 });

  const result = await getYouTubeEmbeddability(youtubeId);
  return Response.json({ ok: true, ...result });
}
