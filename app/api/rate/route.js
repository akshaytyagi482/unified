export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { isBanned } from "@/lib/blocks";
import { ratingFor } from "@/lib/runtimeStore";

/** Video likes/dislikes — toggleable, mutually exclusive. */

const shape = (r, viewer) => ({
  likes: r.likedBy instanceof Set ? r.likedBy.size : (r.likedBy || []).length,
  dislikes: r.dislikedBy instanceof Set ? r.dislikedBy.size : (r.dislikedBy || []).length,
  myRating: !viewer ? null
    : (r.likedBy instanceof Set ? r.likedBy.has(viewer) : (r.likedBy || []).includes(viewer)) ? "like"
    : (r.dislikedBy instanceof Set ? r.dislikedBy.has(viewer) : (r.dislikedBy || []).includes(viewer)) ? "dislike"
    : null,
});

export async function GET(req) {
  const slug = String(new URL(req.url).searchParams.get("slug") || "").slice(0, 120);
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });
  const session = await getSession();
  const conn = await connectDB();
  if (conn) {
    const Rating = (await import("@/models/Rating")).default;
    const r = await Rating.findOne({ slug }).lean();
    return Response.json({ ok: true, ...shape(r || {}, session?.handle) });
  }
  return Response.json({ ok: true, ...shape(ratingFor(slug), session?.handle) });
}

// POST { slug, action: "like"|"dislike", title?, thumbnail? } — toggles.
export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`rate:${session.handle}`, 30, 60);
  if (!rl.allowed) return Response.json({ ok: false, error: "Slow down a moment." }, { status: 429 });

  const b = await req.json().catch(() => ({}));
  const slug = String(b.slug || "").slice(0, 120);
  const action = b.action === "dislike" ? "dislike" : "like";
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });
  const me = session.handle;

  const conn = await connectDB();
  if (conn) {
    const Rating = (await import("@/models/Rating")).default;
    let r = await Rating.findOne({ slug });
    if (!r) r = new Rating({ slug, title: String(b.title || "").slice(0, 200), thumbnail: String(b.thumbnail || "").slice(0, 500), likedBy: [], dislikedBy: [] });
    const inTarget = action === "like" ? r.likedBy.includes(me) : r.dislikedBy.includes(me);
    r.likedBy = r.likedBy.filter((h) => h !== me);
    r.dislikedBy = r.dislikedBy.filter((h) => h !== me);
    if (!inTarget) (action === "like" ? r.likedBy : r.dislikedBy).push(me);
    if (!r.title && b.title) r.title = String(b.title).slice(0, 200);
    if (!r.thumbnail && b.thumbnail) r.thumbnail = String(b.thumbnail).slice(0, 500);
    await r.save();
    return Response.json({ ok: true, ...shape(r.toObject(), me) });
  }

  const r = ratingFor(slug);
  if (!r.title && b.title) r.title = String(b.title).slice(0, 200);
  if (!r.thumbnail && b.thumbnail) r.thumbnail = String(b.thumbnail).slice(0, 500);
  const target = action === "like" ? r.likedBy : r.dislikedBy;
  const had = target.has(me);
  r.likedBy.delete(me);
  r.dislikedBy.delete(me);
  if (!had) target.add(me);
  return Response.json({ ok: true, ...shape(r, me) });
}
