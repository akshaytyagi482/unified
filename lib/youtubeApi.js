import { parseYouTubeId, ytThumb } from "./youtube";

const API = "https://www.googleapis.com/youtube/v3";
const REGION = process.env.YOUTUBE_REGION || "US";
const MAX = 12;
const TTL = 10 * 60 * 1000;
const cache = new Map();

// YouTube returns numeric category IDs. Normalize the useful ones into the
// categories used by the home-page filters so live API results remain browsable.
const CATEGORY_BY_YOUTUBE_ID = {
  10: "music", 15: "pets", 17: "sports", 19: "travel", 20: "gaming",
  22: "irl", 23: "irl", 24: "music", 25: "education", 26: "making",
  27: "education", 28: "science",
};

function keyFor(kind, value, extra = "") {
  return `${kind}:${String(value || "").trim().toLowerCase()}:${String(extra || "").trim()}`;
}

function getCached(key) {
  const hit = cache.get(key);
  if (!hit || hit.expires < Date.now()) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key, value) {
  cache.set(key, { value, expires: Date.now() + TTL });
  return value;
}

function bestThumb(thumbnails = {}, id = "") {
  return (
    thumbnails.maxres?.url ||
    thumbnails.standard?.url ||
    thumbnails.high?.url ||
    thumbnails.medium?.url ||
    thumbnails.default?.url ||
    (id ? ytThumb(id) : "")
  );
}

function parseDuration(iso = "") {
  const m = String(iso).match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return 0;
  return (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
}

function handleFromChannel(title = "") {
  const handle = String(title).toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 30);
  return handle || "youtube";
}

function normalizeVideo(item, channels = {}) {
  const youtubeId = typeof item.id === "string" ? item.id : item.id?.videoId;
  if (!parseYouTubeId(youtubeId)) return null;
  const snippet = item.snippet || {};
  const channel = channels[snippet.channelId] || {};
  const stats = item.statistics || {};
  const details = item.contentDetails || {};
  return {
    slug: youtubeId,
    title: snippet.title || "Untitled video",
    youtubeId,
    thumbnail: bestThumb(snippet.thumbnails, youtubeId),
    channelId: snippet.channelId || null,
    channelName: snippet.channelTitle || "YouTube",
    channelHandle: channel.handle || handleFromChannel(snippet.channelTitle),
    channelAvatar: channel.channelAvatar || null,
    channelSubscriberCount: channel.subscriberCount || 0,
    views: Number(stats.viewCount || 0),
    durationSeconds: parseDuration(details.duration),
    description: snippet.description || "",
    category: CATEGORY_BY_YOUTUBE_ID[Number(snippet.categoryId)] || "",
    publishedAt: snippet.publishedAt || null,
    embeddable: typeof item.status?.embeddable === "boolean" ? item.status.embeddable : null,
    live: false,
  };
}

async function yt(path, params) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return { ok: false, missingKey: true, items: [] };
  const url = new URL(API + path);
  Object.entries({ ...params, key: apiKey }).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  });
  try {
    const res = await fetch(url, { next: { revalidate: 600 } });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: json?.error?.message || "YouTube request failed", items: [] };
    }
    return { ok: true, items: json.items || [], nextPageToken: json.nextPageToken || null };
  } catch (err) {
    return { ok: false, error: err?.message || "YouTube request failed", items: [] };
  }
}

function normalizeChannel(item) {
  const snippet = item.snippet || {};
  const stats = item.statistics || {};
  const channelId = typeof item.id === "string" ? item.id : item.id?.channelId;
  if (!channelId) return null;
  return {
    channelId,
    title: snippet.title || "YouTube channel",
    channelAvatar: bestThumb(snippet.thumbnails),
    subscriberCount: Number(stats.subscriberCount || 0),
    description: snippet.description || "",
    handle: snippet.customUrl ? String(snippet.customUrl).replace(/^@/, "") : handleFromChannel(snippet.title),
  };
}

export async function getYouTubeChannelsByIds(ids = []) {
  const cleanIds = [...new Set(ids.filter(Boolean).map(String))].slice(0, 50);
  if (!cleanIds.length || !process.env.YOUTUBE_API_KEY) return {};
  const missing = [];
  const out = {};
  for (const id of cleanIds) {
    const hit = getCached(keyFor("channel", id));
    if (hit) out[id] = hit;
    else missing.push(id);
  }
  if (missing.length) {
    const detail = await yt("/channels", { part: "snippet,statistics", id: missing.join(","), maxResults: missing.length });
    if (detail.ok) {
      for (const channel of detail.items.map(normalizeChannel).filter(Boolean)) {
        setCached(keyFor("channel", channel.channelId), channel);
        out[channel.channelId] = channel;
      }
    }
  }
  return out;
}

/**
 * Filter stored/catalog videos against YouTube's current embed permission.
 * Status checks are batched and cached; if YouTube's API is unavailable, keep
 * unverified items visible instead of turning a temporary API outage into an
 * empty homepage. Known non-embeddable items are always removed.
 */
export async function filterEmbeddableVideos(videos = []) {
  const input = Array.isArray(videos) ? videos : [];
  if (!input.length) return [];
  const ids = [...new Set(input.map((video) => parseYouTubeId(video?.youtubeId)).filter(Boolean))];
  if (!ids.length || !process.env.YOUTUBE_API_KEY) return input.filter((video) => video?.embeddable !== false);

  const statusById = new Map();
  const missing = [];
  for (const id of ids) {
    const cached = getCached(keyFor("embeddable", id));
    if (cached !== null) statusById.set(id, cached);
    else missing.push(id);
  }

  for (let i = 0; i < missing.length; i += 50) {
    const batch = missing.slice(i, i + 50);
    const result = await yt("/videos", { part: "status", id: batch.join(","), maxResults: batch.length });
    if (!result.ok) continue;
    const found = new Set();
    for (const item of result.items) {
      if (!batch.includes(item.id)) continue;
      const allowed = item.status?.embeddable === true;
      setCached(keyFor("embeddable", item.id), allowed);
      statusById.set(item.id, allowed);
      found.add(item.id);
    }
    for (const id of batch) {
      if (!found.has(id)) {
        setCached(keyFor("embeddable", id), false);
        statusById.set(id, false);
      }
    }
  }

  return input.filter((video) => {
    const id = parseYouTubeId(video?.youtubeId);
    if (!id) return false;
    const status = statusById.has(id) ? statusById.get(id) : video.embeddable;
    return status !== false;
  }).map((video) => {
    const id = parseYouTubeId(video.youtubeId);
    const status = statusById.has(id) ? statusById.get(id) : video.embeddable;
    return status === true ? { ...video, embeddable: true } : video;
  });
}

async function hydrateVideos(ids) {
  const cleanIds = [...new Set(ids.filter(Boolean).map(String))].filter(parseYouTubeId);
  if (!cleanIds.length) return [];
  const detail = await yt("/videos", {
    part: "snippet,contentDetails,statistics,status",
    id: cleanIds.join(","),
    maxResults: cleanIds.length,
  });
  if (!detail.ok) return [];
  const channels = await getYouTubeChannelsByIds(detail.items.map((item) => item.snippet?.channelId).filter(Boolean));
  return detail.items.map((item) => normalizeVideo(item, channels)).filter(Boolean);
}

export async function getYouTubeVideos({ q = "", maxResults = MAX, pageToken = "", channelId = "", order = "date" } = {}) {
  const term = String(q || "").trim();
  const token = String(pageToken || "").trim();
  const ch = String(channelId || "").trim();
  const cacheKey = keyFor(ch ? "channelVideos" : term ? "search" : "popular", term || ch || REGION, (ch ? order + ":" : "") + token);
  const hit = getCached(cacheKey);
  if (hit) return hit;

  if (!process.env.YOUTUBE_API_KEY) {
    return setCached(cacheKey, { ok: false, missingKey: true, videos: [], error: "Missing YOUTUBE_API_KEY" });
  }

  if (ch) {
    const search = await yt("/search", {
      part: "snippet",
      type: "video",
      channelId: ch,
      order: order === "viewCount" ? "viewCount" : "date",
      maxResults,
      pageToken: token,
      safeSearch: "moderate",
    });
    if (!search.ok) return setCached(cacheKey, { ok: false, error: search.error, videos: [], nextPageToken: null });
    const videos = (await hydrateVideos(search.items.map((item) => item.id?.videoId).filter(Boolean))).filter((video) => video.embeddable === true);
    return setCached(cacheKey, { ok: true, videos, nextPageToken: search.nextPageToken || null });
  }

  if (!term) {
    const popular = await yt("/videos", {
      part: "snippet,contentDetails,statistics,status",
      chart: "mostPopular",
      regionCode: REGION,
      maxResults,
      pageToken: token,
    });
    const channels = popular.ok ? await getYouTubeChannelsByIds(popular.items.map((item) => item.snippet?.channelId).filter(Boolean)) : {};
    return setCached(cacheKey, {
      ok: popular.ok,
      error: popular.error,
      videos: popular.ok ? popular.items.map((item) => normalizeVideo(item, channels)).filter((video) => video?.embeddable === true).slice(0, maxResults) : [],
      nextPageToken: popular.nextPageToken || null,
    });
  }

  const search = await yt("/search", {
    part: "snippet",
    type: "video",
    q: term,
    maxResults,
    pageToken: token,
    safeSearch: "moderate",
  });
  if (!search.ok) {
    return setCached(cacheKey, { ok: false, error: search.error, videos: [], nextPageToken: null });
  }
  const ids = search.items.map((item) => item.id?.videoId).filter(Boolean);
  const videos = (await hydrateVideos(ids)).filter((video) => video.embeddable === true);
  return setCached(cacheKey, { ok: true, videos, nextPageToken: search.nextPageToken || null });
}

export async function getYouTubeVideoById(id) {
  const youtubeId = parseYouTubeId(id);
  if (!youtubeId) return null;
  const cacheKey = keyFor("video", youtubeId);
  const hit = getCached(cacheKey);
  if (hit) return hit;
  if (!process.env.YOUTUBE_API_KEY) return null;
  const videos = await hydrateVideos([youtubeId]);
  return setCached(cacheKey, videos[0] || null);
}

/** Return a cached, explicit embeddability result when the Data API is configured. */
export async function getYouTubeEmbeddability(id) {
  const youtubeId = parseYouTubeId(id);
  if (!youtubeId) return { available: true, embeddable: false };
  const cacheKey = keyFor("embeddable", youtubeId);
  const hit = getCached(cacheKey);
  if (hit !== null) return { available: true, embeddable: hit };
  if (!process.env.YOUTUBE_API_KEY) return { available: false, embeddable: null };
  const result = await yt("/videos", { part: "status", id: youtubeId, maxResults: 1 });
  if (!result.ok) return { available: false, embeddable: null };
  const item = result.items[0];
  const status = {
    available: true,
    embeddable: Boolean(item?.status?.embeddable),
  };
  setCached(cacheKey, status.embeddable);
  return status;
}

export async function searchYouTubeChannels({ q = "", maxResults = MAX, pageToken = "" } = {}) {
  const term = String(q || "").trim();
  const token = String(pageToken || "").trim();
  if (!term) return { ok: true, channels: [], nextPageToken: null };
  const cacheKey = keyFor("channelSearch", term, token);
  const hit = getCached(cacheKey);
  if (hit) return hit;
  if (!process.env.YOUTUBE_API_KEY) {
    return setCached(cacheKey, { ok: false, missingKey: true, channels: [], nextPageToken: null, error: "Missing YOUTUBE_API_KEY" });
  }
  const search = await yt("/search", {
    part: "snippet",
    type: "channel",
    q: term,
    maxResults,
    pageToken: token,
    safeSearch: "moderate",
  });
  if (!search.ok) return setCached(cacheKey, { ok: false, error: search.error, channels: [], nextPageToken: null });
  const channelIds = search.items.map((item) => item.id?.channelId).filter(Boolean);
  const byId = await getYouTubeChannelsByIds(channelIds);
  const channels = channelIds.map((id) => byId[id]).filter(Boolean);
  return setCached(cacheKey, { ok: true, channels, nextPageToken: search.nextPageToken || null });
}

export async function getYouTubeChannel(id) {
  const channelId = String(id || "").trim();
  if (!channelId) return null;
  const channels = await getYouTubeChannelsByIds([channelId]);
  return channels[channelId] || null;
}
