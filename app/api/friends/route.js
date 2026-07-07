export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { connectDB } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";
import { listPresence } from "@/lib/redis";
import * as seed from "@/lib/seedData";
import { createNotification } from "@/lib/notify";

/** Friends list with live presence (online + what they're watching) merged in. */
export async function GET() {
  let friends = seed.users.slice(0, 8).map((u) => ({ handle: u.handle, name: u.name, avatar: u.avatar }));
  const presence = await listPresence(friends.map((f) => f.handle));
  friends = friends.map((f) => ({ ...f, presence: presence[f.handle] || null }));
  return Response.json({ ok: true, friends });
}

/** Add / accept a friend (request -> pending -> accepted). */
export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const { action, handle } = await req.json().catch(() => ({}));
  if (handle && (action === "request" || action === "accept")) {
    const text = action === "request" ? `@${session.handle} sent you a friend request` : `@${session.handle} accepted your friend request`;
    createNotification({ toHandle: handle, kind: "friend", text, link: "/" }).catch(() => {});
  }
  const conn = await connectDB();
  if (!conn) return Response.json({ ok: true, mode: "dev", action, handle });

  const User = (await import("@/models/User")).default;
  const Friendship = (await import("@/models/Friendship")).default;
  const me = await User.findOne({ handle: session.handle });
  const other = await User.findOne({ handle });
  if (!me || !other) return Response.json({ ok: false, error: "user not found" }, { status: 404 });

  if (action === "request") {
    await Friendship.updateOne(
      { requester: me._id, addressee: other._id },
      { $setOnInsert: { status: "pending" } },
      { upsert: true }
    );
  } else if (action === "accept") {
    await Friendship.updateOne(
      { requester: other._id, addressee: me._id },
      { $set: { status: "accepted" } }
    );
  }
  return Response.json({ ok: true, action, handle });
}
