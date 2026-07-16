export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { connectDB } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";
import { listPresence } from "@/lib/redis";
import { isBlockedBetween, isBanned } from "@/lib/blocks";
import { createNotification } from "@/lib/notify";
import { createPostHogClient } from "@/lib/posthog";
import { runtimeFriendships, runtimeUsers } from "@/lib/runtimeStore";

const clean = (h) => String(h || "").toLowerCase().replace(/^@/, "").trim();
const publicUser = (u) => ({ handle: u.handle, name: u.name, avatar: u.avatar || "" });

async function dbContext() {
  const conn = await connectDB();
  if (!conn) return null;
  const User = (await import("@/models/User")).default;
  const Friendship = (await import("@/models/Friendship")).default;
  return { User, Friendship };
}

async function usersByIds(User, ids) {
  const rows = await User.find({ _id: { $in: ids } }).select("handle name avatar").lean();
  return new Map(rows.map((u) => [String(u._id), publicUser(u)]));
}

async function listDb(session, ctx) {
  const me = await ctx.User.findOne({ handle: session.handle }).select("_id handle").lean();
  if (!me) return { friends: [], incoming: [], sent: [] };
  const rows = await ctx.Friendship.find({ $or: [{ requester: me._id }, { addressee: me._id }] }).lean();
  const ids = rows.flatMap((r) => [r.requester, r.addressee]).map(String).filter((id) => id !== String(me._id));
  const users = await usersByIds(ctx.User, ids);
  const friends = [];
  const incoming = [];
  const sent = [];
  for (const r of rows) {
    const mine = String(r.requester) === String(me._id);
    const other = users.get(String(mine ? r.addressee : r.requester));
    if (!other) continue;
    if (r.status === "accepted") friends.push(other);
    else if (r.status === "pending" && mine) sent.push(other);
    else if (r.status === "pending") incoming.push(other);
  }
  const presence = await listPresence(friends.map((f) => f.handle));
  return {
    friends: friends.map((f) => ({ ...f, presence: presence[f.handle]?.presence || "offline", watching: presence[f.handle]?.watching || null, party: presence[f.handle]?.party || null })),
    incoming,
    sent,
  };
}

function listRuntime(session) {
  const rows = runtimeFriendships.filter((r) => r.requester === session.handle || r.recipient === session.handle);
  const friends = rows.filter((r) => r.status === "accepted").map((r) => {
    const h = r.requester === session.handle ? r.recipient : r.requester;
    return { handle: h, name: h, avatar: "", presence: "offline" };
  });
  const incoming = rows.filter((r) => r.status === "pending" && r.recipient === session.handle).map((r) => ({ handle: r.requester, name: r.requester, avatar: "" }));
  const sent = rows.filter((r) => r.status === "pending" && r.requester === session.handle).map((r) => ({ handle: r.recipient, name: r.recipient, avatar: "" }));
  return { friends, incoming, sent };
}

export async function GET(req) {
  const url = new URL(req.url);

  // Public friends list for a profile page (?owner=handle) — same visibility
  // as the profile's playlists/subscriptions per the concept. Public info only.
  const owner = clean(url.searchParams.get("owner"));
  if (owner) {
    const ctx = await dbContext();
    if (ctx) {
      const u = await ctx.User.findOne({ handle: owner }).select("_id").lean();
      if (!u) return Response.json({ ok: true, friends: [] });
      const rows = await ctx.Friendship.find({ status: "accepted", $or: [{ requester: u._id }, { addressee: u._id }] }).lean();
      const ids = rows.map((r) => (String(r.requester) === String(u._id) ? r.addressee : r.requester));
      const users = await ctx.User.find({ _id: { $in: ids } }).select("handle name avatar").limit(100).lean();
      return Response.json({ ok: true, friends: users.map(publicUser) });
    }
    const friends = runtimeFriendships
      .filter((r) => r.status === "accepted" && (r.requester === owner || r.recipient === owner))
      .map((r) => { const h = r.requester === owner ? r.recipient : r.requester; return { handle: h, name: h, avatar: "" }; });
    return Response.json({ ok: true, friends });
  }

  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const action = url.searchParams.get("action");
  const q = clean(url.searchParams.get("q"));
  const ctx = await dbContext();

  if (action === "search") {
    if (!q) return Response.json({ ok: true, users: [] });
    if (!ctx) {
      const users = runtimeUsers
        .filter((u) => u.handle !== session.handle && (u.handle.includes(q) || (u.name || "").toLowerCase().includes(q)))
        .slice(0, 10)
        .map(publicUser);
      return Response.json({ ok: true, users });
    }
    const rows = await ctx.User.find({
      handle: { $ne: session.handle },
      $or: [{ handle: { $regex: q, $options: "i" } }, { name: { $regex: q, $options: "i" } }],
    }).select("handle name avatar").limit(10).lean();
    return Response.json({ ok: true, users: rows.map(publicUser) });
  }

  const lists = ctx ? await listDb(session, ctx) : listRuntime(session);
  return Response.json({ ok: true, ...lists });
}

export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const { action, handle } = await req.json().catch(() => ({}));
  const target = clean(handle);
  if (!target || target === session.handle) return Response.json({ ok: false, error: "Choose another user." }, { status: 400 });
  if (action === "request" && (await isBlockedBetween(session.handle, target))) {
    return Response.json({ ok: false, error: "You can't add this user." }, { status: 403 });
  }

  const ctx = await dbContext();
  if (!ctx) {
    const existing = runtimeFriendships.find((r) =>
      (r.requester === session.handle && r.recipient === target) || (r.requester === target && r.recipient === session.handle)
    );
    if (action === "request") {
      if (!existing) runtimeFriendships.push({ requester: session.handle, recipient: target, status: "pending", createdAt: Date.now() });
    } else if (action === "accept" && existing?.recipient === session.handle) existing.status = "accepted";
    else if ((action === "reject" && existing?.recipient === session.handle) || (action === "revoke" && existing?.requester === session.handle)) {
      const i = runtimeFriendships.indexOf(existing);
      if (i >= 0) runtimeFriendships.splice(i, 1);
    }
    return Response.json({ ok: true, mode: "dev" });
  }

  const [me, other] = await Promise.all([
    ctx.User.findOne({ handle: session.handle }),
    ctx.User.findOne({ handle: target }),
  ]);
  if (!me || !other) return Response.json({ ok: false, error: "user not found" }, { status: 404 });

  if (action === "request") {
    const reverse = await ctx.Friendship.findOne({ requester: other._id, addressee: me._id });
    if (reverse?.status === "pending") {
      reverse.status = "accepted";
      await reverse.save();
      const ph = createPostHogClient();
      ph.capture({ distinctId: session.handle, event: "friend_request_accepted", properties: { friendHandle: target } });
      await ph.shutdown();
    } else {
      await ctx.Friendship.updateOne({ requester: me._id, addressee: other._id }, { $setOnInsert: { status: "pending" } }, { upsert: true });
      const ph = createPostHogClient();
      ph.capture({ distinctId: target, event: "friend_request_received", properties: { toHandle: target, fromHandle: session.handle } });
      await ph.shutdown();
    }
    createNotification({ toHandle: target, kind: "friend", text: `@${session.handle} sent you a friend request`, link: "/friends" }).catch(() => {});
  } else if (action === "accept") {
    await ctx.Friendship.updateOne({ requester: other._id, addressee: me._id, status: "pending" }, { $set: { status: "accepted" } });
    const ph = createPostHogClient();
    ph.capture({ distinctId: session.handle, event: "friend_request_accepted", properties: { friendHandle: target } });
    await ph.shutdown();
    createNotification({ toHandle: target, kind: "friend", text: `@${session.handle} accepted your friend request`, link: "/friends" }).catch(() => {});
  } else if (action === "reject") {
    await ctx.Friendship.deleteOne({ requester: other._id, addressee: me._id, status: "pending" });
  } else if (action === "revoke") {
    await ctx.Friendship.deleteOne({ requester: me._id, addressee: other._id, status: "pending" });
  } else if (action === "remove") {
    await ctx.Friendship.deleteOne({ $or: [{ requester: me._id, addressee: other._id }, { requester: other._id, addressee: me._id }], status: "accepted" });
  } else {
    return Response.json({ ok: false, error: "unknown action" }, { status: 400 });
  }

  return Response.json({ ok: true, action, handle: target });
}