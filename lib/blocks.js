import { connectDB } from "./mongodb";
import { blocksFor, runtimeBans } from "./runtimeStore";

/** True when moderation has suspended this account. */
export async function isBanned(handle) {
  if (!handle) return false;
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const u = await User.findOne({ handle }).select("banned").lean();
    return !!u?.banned;
  }
  return runtimeBans.has(handle);
}

/**
 * True when either user has blocked the other. Callers should return a
 * generic error so the response doesn't reveal who blocked whom.
 */
export async function isBlockedBetween(a, b) {
  if (!a || !b || a === b) return false;
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const rows = await User.find({ handle: { $in: [a, b] } }).select("handle blocked").lean();
    const byHandle = new Map(rows.map((u) => [u.handle, u.blocked || []]));
    return (byHandle.get(a) || []).includes(b) || (byHandle.get(b) || []).includes(a);
  }
  return blocksFor(a).has(b) || blocksFor(b).has(a);
}
