import { connectDB } from "./mongodb";
import { blocksFor } from "./runtimeStore";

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
