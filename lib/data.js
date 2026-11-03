import { connectDB } from "./mongodb";
import * as seed from "./seedData";
import { runtimeUploads, runtimeClubs, clubState, runtimeReactions, runtimeBounties, runtimeUsers } from "./runtimeStore";
import { DEFAULT_YT_ID, ytThumb } from "./youtube";
import { filterEmbeddableVideos, getYouTubeVideoById, getYouTubeVideos } from "./youtubeApi";

/**
 * Every getter tries MongoDB first and transparently falls back to bundled
 * seed data when there's no connection — a real MERN app that still builds and
 * previews with zero infrastructure.
 */

// Videos are YouTube embeds in this MVP: ensure every record carries a
// youtubeId (+ derived thumbnail) and is not treated as live.
function withEmbed(v) {
  const youtubeId = v.youtubeId || DEFAULT_YT_ID;
  return { ...v, live: false, youtubeId, thumbnail: v.thumbnail || ytThumb(youtubeId) };
}

export async function getVideos() {
  const youtube = await getYouTubeVideos();
  if (youtube.ok && youtube.videos.length) return youtube.videos;

  const conn = await connectDB();
  if (conn) {
    const Video = (await import("@/models/Video")).default;
    const rows = await Video.find().sort({ publishedAt: -1 }).lean();
    if (rows.length) return filterEmbeddableVideos([...runtimeUploads, ...rows.map(serialize)].map(withEmbed));
  }
  return filterEmbeddableVideos(runtimeUploads.map(withEmbed));
}

export async function getVideoBySlug(slug) {
  let video = null;
  const fromRuntime = runtimeUploads.find((v) => v.slug === slug);
  if (fromRuntime) video = withEmbed(fromRuntime);
  if (!video) {
    const conn = await connectDB();
    if (conn) {
      const Video = (await import("@/models/Video")).default;
      const row = await Video.findOne({ slug }).lean();
      if (row) video = withEmbed(serialize(row));
    }
  }
  if (!video) {
    video = await getYouTubeVideoById(slug);
  }
  if (video) {
    const extra = runtimeReactions.get(slug);
    if (extra?.length) video = { ...video, timestampReactions: [...(video.timestampReactions || []), ...extra] };
  }
  return video;
}

export async function getClubs(q) {
  const conn = await connectDB();
  let list;
  if (conn) {
    // Real clubs only — no seed/mock fallback.
    const Club = (await import("@/models/Club")).default;
    const term = String(q || "").trim().slice(0, 100);
    // Search in MongoDB rather than loading every club into the application.
    // Escape regex operators so a visitor cannot turn their query into a
    // broad or expensive regular expression.
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const filter = term ? { $or: [{ name: { $regex: escaped, $options: "i" } }, { description: { $regex: escaped, $options: "i" } }] } : {};
    const rows = await Club.find(filter).sort({ createdAt: -1 }).limit(term ? 12 : 0).lean();
    list = rows.map(serialize);
  } else {
    list = runtimeClubs.map((c) => {
      const st = clubState(c.slug);
      return { ...c, memberCount: (c.memberCount || 0) + st.members.size };
    });
  }
  if (q) {
    const s = String(q).toLowerCase().slice(0, 100);
    list = list.filter(
      (c) => (c.name || "").toLowerCase().includes(s) || (c.description || "").toLowerCase().includes(s)
    );
  }
  return list;
}

export async function getClubBySlug(slug) {
  const conn = await connectDB();
  if (conn) {
    const Club = (await import("@/models/Club")).default;
    const row = await Club.findOne({ slug }).lean();
    return row ? serialize(row) : null;
  }
  const base = runtimeClubs.find((c) => c.slug === slug);
  if (!base) return null;
  const st = clubState(slug);
  return {
    ...base,
    members: [...st.members],
    threads: st.threads,
    fanArt: st.fanArt,
    memberCount: (base.memberCount || 0) + st.members.size,
  };
}

export async function getBounties() {
  const conn = await connectDB();
  if (conn) {
    const Bounty = (await import("@/models/Bounty")).default;
    const rows = await Bounty.find().sort({ votes: -1 }).lean();
    return rows.map(serialize);
  }
  return [...runtimeBounties].sort((a, b) => b.votes - a.votes);
}

export async function getUserByHandle(handle) {
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const row = await User.findOne({ handle }).lean();
    if (row) return serialize(row);
  }
  return runtimeUsers.find((u) => u.handle === handle) || null;
}

export function getAchievements() {
  return seed.achievements;
}

/** Count a view on our own records (YouTube-API results aren't ours to count). */
export async function bumpViews(slug) {
  const fromRuntime = runtimeUploads.find((v) => v.slug === slug);
  if (fromRuntime) { fromRuntime.views = (fromRuntime.views || 0) + 1; return; }
  const conn = await connectDB();
  if (conn) {
    const Video = (await import("@/models/Video")).default;
    await Video.updateOne({ slug }, { $inc: { views: 1 } });
  }
}

/**
 * Videos my friends are watching right now — friend graph from Mongo, live
 * presence from Redis (written by server/socket.mjs). Empty in dev without
 * either, which the home page renders honestly.
 */
export async function getFriendsWatching(handle) {
  if (!handle) return [];
  try {
    const { listPresence } = await import("./redis");
    let friendHandles = [];
    const conn = await connectDB();
    if (conn) {
      const User = (await import("@/models/User")).default;
      const Friendship = (await import("@/models/Friendship")).default;
      const me = await User.findOne({ handle }).select("_id").lean();
      if (!me) return [];
      const rows = await Friendship.find({ status: "accepted", $or: [{ requester: me._id }, { addressee: me._id }] }).lean();
      const ids = rows.map((r) => (String(r.requester) === String(me._id) ? r.addressee : r.requester));
      const users = await User.find({ _id: { $in: ids } }).select("handle").lean();
      friendHandles = users.map((u) => u.handle);
    } else {
      const { runtimeFriendships } = await import("./runtimeStore");
      friendHandles = runtimeFriendships
        .filter((r) => r.status === "accepted" && (r.requester === handle || r.recipient === handle))
        .map((r) => (r.requester === handle ? r.recipient : r.requester));
    }
    if (!friendHandles.length) return [];
    const presence = await listPresence(friendHandles);
    const slugs = [...new Set(friendHandles.map((h) => presence[h]?.watching).filter(Boolean))].slice(0, 4);
    const videos = await Promise.all(slugs.map((slug) => getVideoBySlug(slug).catch(() => null)));
    return videos.filter(Boolean);
  } catch {
    return [];
  }
}

/** Current, real-time presence for a user's accepted friends. */
export async function getOnlineFriends(handle) {
  if (!handle) return [];
  try {
    const { listPresence } = await import("./redis");
    let friendHandles = [];
    const conn = await connectDB();
    if (conn) {
      const User = (await import("@/models/User")).default;
      const Friendship = (await import("@/models/Friendship")).default;
      const me = await User.findOne({ handle }).select("_id").lean();
      if (!me) return [];
      const rows = await Friendship.find({ status: "accepted", $or: [{ requester: me._id }, { addressee: me._id }] }).lean();
      const ids = rows.map((r) => (String(r.requester) === String(me._id) ? r.addressee : r.requester));
      const users = await User.find({ _id: { $in: ids } }).select("handle").lean();
      friendHandles = users.map((u) => u.handle);
    } else {
      const { runtimeFriendships } = await import("./runtimeStore");
      friendHandles = runtimeFriendships
        .filter((r) => r.status === "accepted" && (r.requester === handle || r.recipient === handle))
        .map((r) => (r.requester === handle ? r.recipient : r.requester));
    }
    if (!friendHandles.length) return [];
    const presence = await listPresence(friendHandles);
    return friendHandles.map((friendHandle) => presence[friendHandle])
      .filter((person) => person && ["online", "watching", "idle"].includes(person.presence));
  } catch {
    return [];
  }
}

/**
 * Latest videos from channels this user subscribes to (YouTube Data API,
 * cached). Empty without a YOUTUBE_API_KEY or subscriptions.
 */
export async function getSubscriptionFeed(handle, { channels = 3, perChannel = 4 } = {}) {
  if (!handle) return [];
  try {
    let subs = [];
    const conn = await connectDB();
    if (conn) {
      const Subscription = (await import("@/models/Subscription")).default;
      subs = await Subscription.find({ subscriberHandle: handle }).sort({ createdAt: -1 }).limit(channels).lean();
    } else {
      const { runtimeSubscriptions } = await import("./runtimeStore");
      subs = runtimeSubscriptions.filter((s) => s.subscriberHandle === handle).slice(0, channels);
    }
    if (!subs.length) return [];
    const results = await Promise.all(subs.map((s) => getYouTubeVideos({ channelId: s.channelId, maxResults: perChannel }).catch(() => null)));
    const videos = [];
    // Interleave channels so one busy channel doesn't take the whole row.
    for (let i = 0; i < perChannel; i++) {
      for (const r of results) if (r?.ok && r.videos[i]) videos.push(r.videos[i]);
    }
    return videos.slice(0, 8);
  } catch {
    return [];
  }
}

/**
 * Videos your friends actually liked (thumbs-up), newest first — the
 * concept's "recommendations based on what your friends enjoy".
 */
export async function getLikedByFriends(handle, limit = 8) {
  if (!handle) return [];
  try {
    const conn = await connectDB();
    if (!conn) return []; // ratings live in-memory in dev; skip the row
    const User = (await import("@/models/User")).default;
    const Friendship = (await import("@/models/Friendship")).default;
    const Rating = (await import("@/models/Rating")).default;
    const me = await User.findOne({ handle }).select("_id").lean();
    if (!me) return [];
    const rows = await Friendship.find({ status: "accepted", $or: [{ requester: me._id }, { addressee: me._id }] }).lean();
    const ids = rows.map((r) => (String(r.requester) === String(me._id) ? r.addressee : r.requester));
    const users = await User.find({ _id: { $in: ids } }).select("handle").lean();
    const friendHandles = users.map((u) => u.handle);
    if (!friendHandles.length) return [];
    const ratings = await Rating.find({ likedBy: { $in: friendHandles } }).sort({ updatedAt: -1 }).limit(limit * 2).lean();
    return ratings
      .filter((r) => !(r.likedBy || []).includes(handle)) // things I haven't already liked myself
      .slice(0, limit)
      .map((r) => ({
        slug: r.slug,
        title: r.title || r.slug,
        thumbnail: r.thumbnail || "",
        likedByFriends: (r.likedBy || []).filter((h) => friendHandles.includes(h)),
      }));
  } catch {
    return [];
  }
}

/** Videos this user thumbed up, newest first — the Liked Videos page. */
export async function getMyLiked(handle, limit = 60) {
  if (!handle) return [];
  try {
    const conn = await connectDB();
    if (conn) {
      const Rating = (await import("@/models/Rating")).default;
      const rows = await Rating.find({ likedBy: handle }).sort({ updatedAt: -1 }).limit(limit).lean();
      return rows.map((r) => ({ slug: r.slug, title: r.title || r.slug, thumbnail: r.thumbnail || "" }));
    }
    const { runtimeRatings } = await import("./runtimeStore");
    return [...runtimeRatings.entries()]
      .filter(([, r]) => r.likedBy.has(handle))
      .slice(0, limit)
      .map(([slug, r]) => ({ slug, title: r.title || slug, thumbnail: r.thumbnail || "" }));
  } catch {
    return [];
  }
}

/** Most recent watch-history entries — home page "Continue watching" row. */
export async function getRecentlyWatched(handle, limit = 8) {
  if (!handle) return [];
  try {
    const conn = await connectDB();
    if (conn) {
      const User = (await import("@/models/User")).default;
      const u = await User.findOne({ handle }).select("history").lean();
      return (u?.history || []).slice(0, limit).map(serialize);
    }
    const { runtimeUsers: users } = await import("./runtimeStore");
    const u = users.find((x) => x.handle === handle);
    return (u?.history || []).slice(0, limit);
  } catch {
    return [];
  }
}

/**
 * Attach derived achievement metrics (friend count, uploads, total views,
 * fulfilled bounties) that aren't stored as counters on the user document.
 */
export async function enrichAchievementStats(user) {
  if (!user?.handle) return user;
  const out = { ...user };
  try {
    const conn = await connectDB();
    if (conn) {
      const [User, Friendship, Video, Bounty] = await Promise.all([
        import("@/models/User").then((m) => m.default),
        import("@/models/Friendship").then((m) => m.default),
        import("@/models/Video").then((m) => m.default),
        import("@/models/Bounty").then((m) => m.default),
      ]);
      const me = await User.findOne({ handle: user.handle }).select("_id").lean();
      const [friendsCount, myVideos, bountiesFulfilled] = await Promise.all([
        me ? Friendship.countDocuments({ status: "accepted", $or: [{ requester: me._id }, { addressee: me._id }] }) : 0,
        Video.find({ channelHandle: user.handle }).select("views").lean(),
        Bounty.countDocuments({ creatorHandle: user.handle, status: "fulfilled" }),
      ]);
      out.friendsCount = friendsCount;
      out.uploadsCount = myVideos.length;
      out.totalViews = myVideos.reduce((sum, v) => sum + (v.views || 0), 0);
      out.bountiesFulfilled = bountiesFulfilled;
    } else {
      const { runtimeFriendships, runtimeUploads, runtimeBounties } = await import("./runtimeStore");
      out.friendsCount = runtimeFriendships.filter((r) => r.status === "accepted" && (r.requester === user.handle || r.recipient === user.handle)).length;
      const mine = runtimeUploads.filter((v) => v.channelHandle === user.handle);
      out.uploadsCount = mine.length;
      out.totalViews = mine.reduce((sum, v) => sum + (v.views || 0), 0);
      out.bountiesFulfilled = runtimeBounties.filter((b) => b.creatorHandle === user.handle && b.status === "fulfilled").length;
    }
  } catch {}
  return out;
}

/**
 * "Popular with your friends" — latest videos from channels my friends
 * subscribe to (excluding channels I already follow). Needs the YouTube API.
 */
export async function getFriendRecommendations(handle, { channels = 3, perChannel = 3 } = {}) {
  if (!handle) return [];
  try {
    let friendHandles = [];
    let mySubIds = new Set();
    let friendSubs = [];
    const conn = await connectDB();
    if (conn) {
      const User = (await import("@/models/User")).default;
      const Friendship = (await import("@/models/Friendship")).default;
      const Subscription = (await import("@/models/Subscription")).default;
      const me = await User.findOne({ handle }).select("_id").lean();
      if (!me) return [];
      const rows = await Friendship.find({ status: "accepted", $or: [{ requester: me._id }, { addressee: me._id }] }).lean();
      const ids = rows.map((r) => (String(r.requester) === String(me._id) ? r.addressee : r.requester));
      const users = await User.find({ _id: { $in: ids } }).select("handle").lean();
      friendHandles = users.map((u) => u.handle);
      if (!friendHandles.length) return [];
      const [mine, theirs] = await Promise.all([
        Subscription.find({ subscriberHandle: handle }).select("channelId").lean(),
        Subscription.find({ subscriberHandle: { $in: friendHandles } }).select("channelId").lean(),
      ]);
      mySubIds = new Set(mine.map((s) => s.channelId));
      friendSubs = theirs.map((s) => s.channelId);
    } else {
      const { runtimeFriendships, runtimeSubscriptions } = await import("./runtimeStore");
      friendHandles = runtimeFriendships
        .filter((r) => r.status === "accepted" && (r.requester === handle || r.recipient === handle))
        .map((r) => (r.requester === handle ? r.recipient : r.requester));
      if (!friendHandles.length) return [];
      mySubIds = new Set(runtimeSubscriptions.filter((s) => s.subscriberHandle === handle).map((s) => s.channelId));
      friendSubs = runtimeSubscriptions.filter((s) => friendHandles.includes(s.subscriberHandle)).map((s) => s.channelId);
    }
    // Rank channels by how many friends follow them; skip ones I already follow.
    const counts = new Map();
    for (const id of friendSubs) if (!mySubIds.has(id)) counts.set(id, (counts.get(id) || 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, channels).map(([id]) => id);
    if (!top.length) return [];
    const results = await Promise.all(top.map((id) => getYouTubeVideos({ channelId: id, maxResults: perChannel }).catch(() => null)));
    const videos = [];
    for (let i = 0; i < perChannel; i++) {
      for (const r of results) if (r?.ok && r.videos[i]) videos.push(r.videos[i]);
    }
    return videos.slice(0, 8);
  } catch {
    return [];
  }
}

function serialize(doc) {
  return JSON.parse(JSON.stringify(doc));
}
