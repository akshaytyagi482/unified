import { connectDB } from "./mongodb";
import * as seed from "./seedData";
import { runtimeUploads, runtimeClubs, clubState, runtimeReactions, runtimeBounties } from "./runtimeStore";
import { DEFAULT_YT_ID, ytThumb } from "./youtube";
import { getYouTubeVideoById, getYouTubeVideos } from "./youtubeApi";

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
    if (rows.length) return [...runtimeUploads, ...rows.map(serialize)].map(withEmbed);
  }
  return [...runtimeUploads, ...seed.videos.map(seed.withChannel)].map(withEmbed);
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
    const v = seed.videos.find((x) => x.slug === slug);
    video = v ? withEmbed(seed.withChannel(v)) : null;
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
    const Club = (await import("@/models/Club")).default;
    const rows = await Club.find().sort({ createdAt: -1 }).lean();
    list = rows.length ? rows.map(serialize) : seed.clubs.slice();
  } else {
    list = [...runtimeClubs, ...seed.clubs].map((c) => {
      const st = clubState(c.slug);
      return { ...c, memberCount: (c.memberCount || 0) + st.members.size };
    });
  }
  if (q) {
    const s = String(q).toLowerCase();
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
    if (row) return serialize(row);
    const s = seed.clubs.find((c) => c.slug === slug);
    return s ? { ...s, members: [], threads: [], fanArt: [] } : null;
  }
  const base = runtimeClubs.find((c) => c.slug === slug) || seed.clubs.find((c) => c.slug === slug);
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
    if (rows.length) return rows.map(serialize);
  }
  return [...runtimeBounties, ...seed.bounties].sort((a, b) => b.votes - a.votes);
}

export async function getUserByHandle(handle) {
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const row = await User.findOne({ handle }).lean();
    if (row) return serialize(row);
  }
  return seed.users.find((u) => u.handle === handle) || null;
}

export function getAchievements() {
  return seed.achievements;
}

function serialize(doc) {
  return JSON.parse(JSON.stringify(doc));
}
