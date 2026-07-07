export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { runtimePlaylists } from "@/lib/runtimeStore";

const ser = (x) => JSON.parse(JSON.stringify(x));

async function load(id, handle) {
  const conn = await connectDB();
  if (conn) {
    const Playlist = (await import("@/models/Playlist")).default;
    const doc = await Playlist.findById(id).catch(() => null);
    if (!doc || doc.ownerHandle !== handle) return { err: 404 };
    return { conn, doc };
  }
  const doc = runtimePlaylists.find((p) => p._id === id && p.ownerHandle === handle);
  return doc ? { conn: null, doc } : { err: 404 };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const r = await load(id, session.handle);
  if (r.err) return Response.json({ ok: false, error: "not found" }, { status: 404 });

  if (b.action === "add-video") {
    const video = { youtubeId: String(b.youtubeId || "").slice(0, 20), title: String(b.title || "").slice(0, 200), thumbnail: String(b.thumbnail || "") };
    if (!video.youtubeId) return Response.json({ ok: false, error: "video required" }, { status: 400 });
    if (!(r.doc.videos || []).some((v) => v.youtubeId === video.youtubeId)) r.doc.videos.push(video);
  } else if (b.action === "remove-video") {
    r.doc.videos = (r.doc.videos || []).filter((v) => v.youtubeId !== String(b.youtubeId || ""));
  } else {
    const title = String(b.title || "").slice(0, 80).trim();
    if (title) r.doc.title = title;
  }
  if (r.conn) await r.doc.save();
  return Response.json({ ok: true, playlist: ser(r.doc) });
}

export async function DELETE(_req, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const Playlist = (await import("@/models/Playlist")).default;
    await Playlist.deleteOne({ _id: id, ownerHandle: session.handle });
  } else {
    const i = runtimePlaylists.findIndex((p) => p._id === id && p.ownerHandle === session.handle);
    if (i >= 0) runtimePlaylists.splice(i, 1);
  }
  return Response.json({ ok: true });
}
