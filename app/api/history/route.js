export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { runtimeUsers } from "@/lib/runtimeStore";

/** Your own watch history — private, owner-only. DELETE clears it. */
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const u = await User.findOne({ handle: session.handle }).select("history").lean();
    return Response.json({ ok: true, history: u?.history || [] });
  }
  const u = runtimeUsers.find((x) => x.handle === session.handle);
  return Response.json({ ok: true, history: u?.history || [] });
}

export async function DELETE() {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    await User.updateOne({ handle: session.handle }, { $set: { history: [] } });
  } else {
    const u = runtimeUsers.find((x) => x.handle === session.handle);
    if (u) u.history = [];
  }
  return Response.json({ ok: true });
}
