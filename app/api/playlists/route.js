export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { runtimePlaylists } from "@/lib/runtimeStore";

const ser = (x) => JSON.parse(JSON.stringify(x));

export async function GET(req) {
  const url = new URL(req.url);
  const owner = String(url.searchParams.get("owner") || "").toLowerCase().trim();
  const session = await getSession();
  const handle = owner || session?.handle;
  if (!handle) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const Playlist = (await import("@/models/Playlist")).default;
    const rows = await Playlist.find({ ownerHandle: handle }).sort({ createdAt: -1 }).lean();
    return Response.json({ ok: true, playlists: rows.map(ser), readonly: session?.handle !== handle });
  }
  return Response.json({ ok: true, playlists: runtimePlaylists.filter((p) => p.ownerHandle === handle), readonly: session?.handle !== handle });
}

export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const title = String(b.title || "New playlist").slice(0, 80).trim();
  if (!title) return Response.json({ ok: false, error: "Title required." }, { status: 400 });
  const conn = await connectDB();
  if (conn) {
    const Playlist = (await import("@/models/Playlist")).default;
    const created = await Playlist.create({ ownerHandle: session.handle, title, videos: [] });
    return Response.json({ ok: true, playlist: ser(created) });
  }
  const playlist = { _id: "pl_" + Math.random().toString(36).slice(2, 8), ownerHandle: session.handle, title, videos: [], createdAt: new Date().toISOString() };
  runtimePlaylists.unshift(playlist);
  return Response.json({ ok: true, playlist });
}
