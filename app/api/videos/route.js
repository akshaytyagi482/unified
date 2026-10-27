export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getVideos, getVideoBySlug } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { parseYouTubeId, ytThumb } from "@/lib/youtube";
import { runtimeUploads } from "@/lib/runtimeStore";
import { isBanned } from "@/lib/blocks";
import { createPostHogClient } from "@/lib/posthog";
import { getYouTubeEmbeddability } from "@/lib/youtubeApi";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  if (slug) {
    const video = await getVideoBySlug(slug);
    if (!video) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ video });
  }
  const videos = await getVideos();
  return NextResponse.json({ count: videos.length, videos });
}

const CATS = ["gaming", "music", "science", "coding", "food", "outdoors", "travel", "making", "lofi", "education", "podcasts", "irl"];
const slugify = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "video";

// POST /api/videos — add a video by pasting a YouTube link (embed, not hosted).
export async function POST(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Please sign in to add a video." }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`addvideo:${session.handle}`, 10, 300);
  if (!rl.allowed) return NextResponse.json({ ok: false, error: "Too many videos too fast — try again shortly." }, { status: 429 });

  const body = await request.json().catch(() => ({}));
  const youtubeId = parseYouTubeId(body.url || body.youtubeId);
  if (!youtubeId) return NextResponse.json({ ok: false, error: "Please paste a valid YouTube link." }, { status: 400 });

  const embedStatus = await getYouTubeEmbeddability(youtubeId);
  if (embedStatus.available && !embedStatus.embeddable) {
    return NextResponse.json({ ok: false, error: "This video cannot be played on YouToo because its owner has disabled embedding." }, { status: 422 });
  }

  const title = String(body.title || "").slice(0, 140).trim() || "Untitled video";
  const description = String(body.description || "").slice(0, 2000).trim();
  const category = CATS.includes(body.category) ? body.category : "irl";
  const slug = `${slugify(title)}-${youtubeId.slice(0, 6).toLowerCase()}`;

  const record = {
    slug, title, description, category, youtubeId,
    ...(embedStatus.available ? { embeddable: embedStatus.embeddable } : {}),
    thumbnail: ytThumb(youtubeId),
    channelName: session.name || session.handle,
    channelHandle: session.handle,
    views: 0, live: false, exclusive: true, source: "youtube",
    publishedAt: new Date().toISOString(),
  };

  const conn = await connectDB();
  if (conn) {
    try {
      const Video = (await import("@/models/Video")).default;
      await Video.create({ ...record, publishedAt: new Date() });
    } catch {
      return NextResponse.json({ ok: false, error: "Could not save video." }, { status: 500 });
    }
  } else {
    runtimeUploads.unshift(record); // dev/no-DB: show immediately
  }
  const posthog = createPostHogClient();
  posthog.capture({
    distinctId: session.handle,
    event: "video_added",
    properties: { category, source: "youtube" },
  });
  await posthog.shutdown();
  return NextResponse.json({ ok: true, slug });
}


// DELETE /api/videos?slug=... — remove a video you added.
export async function DELETE(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug) return NextResponse.json({ ok: false, error: "slug required" }, { status: 400 });
  const conn = await connectDB();
  if (conn) {
    const Video = (await import("@/models/Video")).default;
    const v = await Video.findOne({ slug });
    if (!v) return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
    if (v.channelHandle !== session.handle) return NextResponse.json({ ok: false, error: "You can only delete your own videos." }, { status: 403 });
    await Video.deleteOne({ slug });
    return NextResponse.json({ ok: true });
  }
  const i = runtimeUploads.findIndex((x) => x.slug === slug);
  if (i >= 0 && runtimeUploads[i].channelHandle === session.handle) { runtimeUploads.splice(i, 1); return NextResponse.json({ ok: true }); }
  return NextResponse.json({ ok: false, error: "You can only delete your own videos." }, { status: 403 });
}
