export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { connectDB } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/lib/redis";
import { runtimeReactions } from "@/lib/runtimeStore";
import { isBanned } from "@/lib/blocks";

/** Timestamp reactions — emoji/notes pinned to a moment for friends to find. */
export async function GET(req) {
  const slug = new URL(req.url).searchParams.get("slug");
  const conn = await connectDB();
  if (conn && slug) {
    const Video = (await import("@/models/Video")).default;
    const v = await Video.findOne({ slug }).select("timestampReactions").lean();
    const extra = runtimeReactions.get(slug) || [];
    return Response.json({ ok: true, reactions: [...(v?.timestampReactions || []), ...extra] });
  }
  return Response.json({ ok: true, reactions: (slug && runtimeReactions.get(slug)) || [] });
}

export async function POST(req) {
  const session = await getSession();
  const { slug, t, emoji, note } = await req.json().catch(() => ({}));
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });
  if (session?.handle && (await isBanned(session.handle))) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`react:${session?.handle || "anon"}`, 30, 60);
  if (!rl.allowed) return Response.json({ ok: false, error: "rate limited" }, { status: 429 });

  const reaction = { authorName: session?.name || session?.handle || "You", t: Number(t) || 0, emoji: emoji || "❤", note: String(note || "").slice(0, 140) };
  const conn = await connectDB();
  if (conn) {
    const Video = (await import("@/models/Video")).default;
    await Video.updateOne({ slug }, { $push: { timestampReactions: reaction } });
    if (session?.handle) {
      // Feeds the "Moment Marker" viewer achievement.
      const User = (await import("@/models/User")).default;
      User.updateOne({ handle: session.handle }, { $inc: { reactionsCount: 1 } }).catch(() => {});
    }
  } else {
    const arr = runtimeReactions.get(slug) || [];
    arr.push(reaction);
    runtimeReactions.set(slug, arr);
  }
  return Response.json({ ok: true, reaction });
}
