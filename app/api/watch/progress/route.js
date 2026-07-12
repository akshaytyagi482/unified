export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { runtimeUsers } from "@/lib/runtimeStore";

/**
 * Achievement fuel. The player posts a heartbeat every ~30s of actual
 * playback ({seconds}) and one-off events ({event:"party-hosted"}).
 * hoursWatched/partiesHosted feed the viewer achievement track.
 */
export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const rl = await rateLimit(`watchprog:${session.handle}`, 10, 60);
  if (!rl.allowed) return Response.json({ ok: false, error: "rate limited" }, { status: 429 });

  const b = await req.json().catch(() => ({}));
  const inc = {};
  if (b.event === "party-hosted") inc.partiesHosted = 1;
  else {
    // Clamp: a heartbeat can never claim more than 2 minutes of watching.
    const seconds = Math.min(120, Math.max(0, Number(b.seconds) || 0));
    if (!seconds) return Response.json({ ok: false, error: "nothing to record" }, { status: 400 });
    inc.hoursWatched = seconds / 3600;
  }

  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    await User.updateOne({ handle: session.handle }, { $inc: inc });
  } else {
    const u = runtimeUsers.find((x) => x.handle === session.handle);
    if (u) {
      u.hoursWatched = (u.hoursWatched || 0) + (inc.hoursWatched || 0);
      u.partiesHosted = (u.partiesHosted || 0) + (inc.partiesHosted || 0);
    }
  }
  return Response.json({ ok: true });
}
