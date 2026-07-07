export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { getVideos, getClubs } from "@/lib/data";
import { connectDB } from "@/lib/mongodb";
import * as seed from "@/lib/seedData";
import { getYouTubeVideos } from "@/lib/youtubeApi";

export async function GET(req) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const localOnly = url.searchParams.get("local") === "1";
  if (!q) return Response.json({ ok: true, q: "", videos: [], clubs: [], users: [] });

  const [youtube, fallbackVideos, clubs] = await Promise.all([
    localOnly ? Promise.resolve({ ok: true, videos: [] }) : getYouTubeVideos({ q }),
    localOnly ? Promise.resolve([]) : getVideos(),
    getClubs(q),
  ]);
  const sourceVideos = youtube.ok && youtube.videos.length
    ? youtube.videos
    : fallbackVideos.filter((v) => (v.title || "").toLowerCase().includes(q) || (v.channelName || "").toLowerCase().includes(q));
  const vids = localOnly ? [] : sourceVideos
    .slice(0, 12)
    .map((v) => ({ slug: v.slug, title: v.title, youtubeId: v.youtubeId, thumbnail: v.thumbnail, channelName: v.channelName, channelHandle: v.channelHandle, views: v.views, description: v.description, publishedAt: v.publishedAt }));
  const cl = (clubs || []).slice(0, 12).map((c) => ({ slug: c.slug, name: c.name, description: c.description, banner: c.banner }));

  let users = [];
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const rows = await User.find({ $or: [{ handle: { $regex: q, $options: "i" } }, { name: { $regex: q, $options: "i" } }] }).select("handle name avatar").limit(12).lean();
    users = rows.map((u) => ({ handle: u.handle, name: u.name, avatar: u.avatar }));
  } else {
    users = seed.users.filter((u) => u.handle.toLowerCase().includes(q) || (u.name || "").toLowerCase().includes(q)).slice(0, 12).map((u) => ({ handle: u.handle, name: u.name, avatar: u.avatar }));
  }
  return Response.json({ ok: true, q, videos: vids, clubs: cl, users });
}
