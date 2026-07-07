export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { getVideos, getClubs } from "@/lib/data";
import { connectDB } from "@/lib/mongodb";
import * as seed from "@/lib/seedData";

export async function GET(req) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim().toLowerCase();
  if (!q) return Response.json({ ok: true, q: "", videos: [], clubs: [], users: [] });

  const [videos, clubs] = await Promise.all([getVideos(), getClubs(q)]);
  const vids = videos
    .filter((v) => (v.title || "").toLowerCase().includes(q) || (v.channelName || "").toLowerCase().includes(q))
    .slice(0, 12)
    .map((v) => ({ slug: v.slug, title: v.title, thumbnail: v.thumbnail, channelName: v.channelName }));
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
