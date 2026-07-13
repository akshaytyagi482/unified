export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { categoryByKey } from "@/lib/categories";
import { runtimeUsers } from "@/lib/runtimeStore";

/**
 * Achievement fuel. The player posts a heartbeat every ~30s of actual
 * playback ({seconds, category?, inParty?}) and one-off events
 * ({event:"party-hosted"|"party-joined"}). These counters feed the
 * viewer achievement track.
 */
export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const rl = await rateLimit(`watchprog:${session.handle}`, 12, 60);
  if (!rl.allowed) return Response.json({ ok: false, error: "rate limited" }, { status: 429 });

  const b = await req.json().catch(() => ({}));
  const inc = {};
  let categoryKey = null;
  if (b.event === "party-hosted") inc.partiesHosted = 1;
  else if (b.event === "party-joined") inc.partiesJoined = 1;
  else {
    // Clamp: a heartbeat can never claim more than 2 minutes of watching.
    const seconds = Math.min(120, Math.max(0, Number(b.seconds) || 0));
    if (!seconds) return Response.json({ ok: false, error: "nothing to record" }, { status: 400 });
    inc.hoursWatched = seconds / 3600;
    if (b.inParty === true) inc.partyHours = seconds / 3600;
    categoryKey = categoryByKey(typeof b.category === "string" ? b.category : "")?.key || null;
  }

  // Watch history entry — rides every heartbeat so the resume position and
  // progress stay current (history records real watching, not page loads).
  const hist = b.video && typeof b.video === "object" && b.video.slug
    ? {
        slug: String(b.video.slug).slice(0, 120),
        title: String(b.video.title || "").slice(0, 200),
        thumbnail: String(b.video.thumbnail || "").slice(0, 500),
        position: Math.max(0, Math.round(Number(b.position) || 0)),
        duration: Math.max(0, Math.round(Number(b.duration) || 0)),
        at: new Date(),
      }
    : null;

  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const update = { $inc: inc };
    if (categoryKey) update.$addToSet = { categoriesWatched: categoryKey };
    await User.updateOne({ handle: session.handle }, update);
    if (hist) {
      // Move-to-front, capped at 50 ($pull and $push can't share one update).
      await User.updateOne({ handle: session.handle }, { $pull: { history: { slug: hist.slug } } });
      await User.updateOne({ handle: session.handle }, { $push: { history: { $each: [hist], $position: 0, $slice: 50 } } });
    }
  } else {
    const u = runtimeUsers.find((x) => x.handle === session.handle);
    if (u) {
      u.hoursWatched = (u.hoursWatched || 0) + (inc.hoursWatched || 0);
      u.partyHours = (u.partyHours || 0) + (inc.partyHours || 0);
      u.partiesHosted = (u.partiesHosted || 0) + (inc.partiesHosted || 0);
      u.partiesJoined = (u.partiesJoined || 0) + (inc.partiesJoined || 0);
      if (categoryKey) u.categoriesWatched = [...new Set([...(u.categoriesWatched || []), categoryKey])];
      if (hist) u.history = [hist, ...(u.history || []).filter((h) => h.slug !== hist.slug)].slice(0, 50);
    }
  }
  return Response.json({ ok: true });
}
