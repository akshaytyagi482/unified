export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { listPresence } from "@/lib/redis";
import { runtimeFriendships } from "@/lib/runtimeStore";

/**
 * Who among my friends is online right now. Presence is written to Redis by
 * the realtime server (server/socket.mjs); with no Redis or no socket server
 * this correctly reports nobody online instead of demo people.
 */
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ ok: true, online: 0, roster: [] });

  let handles = [];
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const Friendship = (await import("@/models/Friendship")).default;
    const me = await User.findOne({ handle: session.handle }).select("_id").lean();
    if (me) {
      const rows = await Friendship.find({ status: "accepted", $or: [{ requester: me._id }, { addressee: me._id }] }).lean();
      const ids = rows.map((r) => (String(r.requester) === String(me._id) ? r.addressee : r.requester));
      const users = await User.find({ _id: { $in: ids } }).select("handle").lean();
      handles = users.map((u) => u.handle);
    }
  } else {
    handles = runtimeFriendships
      .filter((r) => r.status === "accepted" && (r.requester === session.handle || r.recipient === session.handle))
      .map((r) => (r.requester === session.handle ? r.recipient : r.requester));
  }

  const presence = await listPresence(handles);
  const roster = handles
    .filter((h) => presence[h])
    .map((h) => ({ handle: h, presence: presence[h].presence || "online", watching: presence[h].watching || null, party: presence[h].party || null }));
  return Response.json({ ok: true, online: roster.length, roster });
}
