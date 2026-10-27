/**
 * YouToo realtime server — Express + Socket.IO (the "E"/"N" of MERN's realtime
 * side). Optional: the Next.js app runs fully without it, but with it you get
 * live presence, watch-party sync, timestamp reactions, live/stream chat with
 * viewer counts, Channel-Club text channels and DMs.
 *
 *   npm run socket        (connect clients to NEXT_PUBLIC_SOCKET_URL)
 *
 * Set REDIS_URL to activate the Socket.IO Redis adapter -> the whole realtime
 * layer then scales horizontally across multiple Node instances, with shared
 * live-viewer counters. Without it, everything works single-instance in memory.
 */
import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { jwtVerify } from "jose";

const PORT = process.env.PORT || process.env.SOCKET_PORT || 4000;
const REDIS_URL = process.env.REDIS_URL;

// Identity: clients send a short-lived JWT (from /api/auth/socket-token) in
// the handshake; we verify it with the shared AUTH_SECRET and use ONLY the
// verified handle for presence, party control and personal rooms. Without
// AUTH_SECRET we fall back to trusting claimed identities — dev only.
const AUTH_SECRET = process.env.AUTH_SECRET;
const DEV_TRUST = !AUTH_SECRET;
if (DEV_TRUST) console.warn("⚠ AUTH_SECRET not set — trusting client-claimed identities (dev only, do not run in production)");
const secretKey = AUTH_SECRET ? new TextEncoder().encode(AUTH_SECRET) : null;

// Comma-separated allow-list (e.g. "https://youtoo.example"). "*" stays the
// dev default so local setups keep working with zero config.
const ORIGINS = (process.env.SOCKET_CORS_ORIGIN || "*").split(",").map((s) => s.trim()).filter(Boolean);
const corsOrigin = ORIGINS.includes("*") ? "*" : ORIGINS;

const app = express();
app.use(cors({ origin: corsOrigin }));
app.get("/health", async (_req, res) => {
  let registryReady = false;
  if (redis) {
    try { registryReady = (await redis.ping()) === "PONG"; } catch {}
  }
  res.json({ ok: true, service: "youtoo-realtime", redis: registryReady, publicPartyDirectory: registryReady });
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: corsOrigin } });

// ---- Optional Redis adapter (horizontal scale) + shared counters ----
let redis = null;
if (REDIS_URL) {
  try {
    const { createAdapter } = await import("@socket.io/redis-adapter");
    const { default: Redis } = await import("ioredis");
    const pub = new Redis(REDIS_URL);
    const sub = pub.duplicate();
    io.adapter(createAdapter(pub, sub));
    redis = pub;
    console.log("✓ Socket.IO Redis adapter active — multi-instance ready");
  } catch (e) {
    console.warn("Redis adapter unavailable, single-instance mode:", e.message);
  }
}

const presence = new Map(); // socketId -> { handle, name, watching, presence }
const parties = new Map(); // partyId -> { anchor, isPlaying, hostHandle, members: Map<socketId, user> }
const viewers = new Map(); // slug -> Set(socketId)  (local viewer count fallback)

// A user can have the dashboard open in one tab and a video open in another.
// Clients need one state per person, with "watching" taking precedence over a
// second tab that is merely online.
function presenceSnapshot() {
  const byHandle = new Map();
  for (const row of presence.values()) {
    if (!row?.handle) continue;
    const current = byHandle.get(row.handle);
    if (!current || (row.presence === "watching" && current.presence !== "watching")) byHandle.set(row.handle, row);
  }
  return Array.from(byHandle.values());
}

async function liveCount(slug, delta) {
  if (redis) return Math.max(0, await redis.incrby(`count:live:${slug}`, delta));
  const set = viewers.get(slug) || new Set();
  return set.size;
}

// ---- Redis mirrors (same key/payload formats lib/redis.js reads) ----
// presence:<handle> lets the Next.js API annotate friend lists with live
// status; party:<id> lets parties survive a socket-server restart.
async function mirrorPresence(user) {
  if (!redis || !user?.handle) return;
  const canonical = presenceSnapshot().find((row) => row.handle === user.handle) || user;
  try {
    await redis.set(
      `presence:${canonical.handle}`,
      JSON.stringify({ handle: canonical.handle, name: canonical.name || canonical.handle, presence: canonical.presence || "online", watching: canonical.watching || null, party: canonical.party || null, ts: Date.now() }),
      "EX", 45
    );
  } catch {}
}
async function clearPresence(handle) {
  if (!redis || !handle) return;
  // Another tab may still be connected under the same handle.
  const remaining = presenceSnapshot().find((p) => p.handle === handle);
  if (remaining) { await mirrorPresence(remaining); return; }
  try { await redis.del(`presence:${handle}`); } catch {}
}
const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
function sanitizeVideo(video) {
  if (!video || typeof video !== "object") return null;
  const youtubeId = YT_ID_RE.test(String(video.youtubeId || "")) ? String(video.youtubeId) : "";
  return {
    youtubeId,
    slug: String(video.slug || youtubeId || "").slice(0, 120),
    title: String(video.title || "").slice(0, 140),
    thumbnail: String(video.thumbnail || "").slice(0, 500),
  };
}

async function savePartyState(partyId, party) {
  if (!redis) return;
  try {
    await redis.set(`party:${partyId}`, JSON.stringify({ anchor: party.anchor, isPlaying: party.isPlaying, hostHandle: party.hostHandle, visibility: party.visibility, video: party.video, queue: party.queue || [], suggestions: party.suggestions || [], updatedAt: Date.now() }), "EX", 60 * 60 * 6);
    if (partyRoster(party).length) await publicUpsert(partyId, party);
    else await publicRemove(partyId);
  } catch (e) {
    console.warn("[youtoo] Could not update shared party registry:", e.message);
  }
}

// ---- Public party registry (the home page's "live parties" rail) ----
// Hash parties:public — one JSON entry per listed party. The Next.js API
// filters by updatedAt so crashed-server leftovers age out.
async function publicUpsert(partyId, party) {
  if (!redis || party.visibility !== "public") return;
  try {
    await redis.hset("parties:public", partyId, JSON.stringify({
      partyId,
      slug: party.video?.slug || partyId,
      title: party.video?.title || "Watch party",
      thumbnail: party.video?.thumbnail || "",
      hostHandle: party.hostHandle,
      members: partyRoster(party).length,
      updatedAt: Date.now(),
    }));
  } catch (e) {
    console.warn("[youtoo] Could not list public party:", e.message);
  }
}
async function publicRemove(partyId) {
  if (!redis) return;
  try { await redis.hdel("parties:public", partyId); } catch {}
}
async function restorePartyState(partyId) {
  if (!redis) return null;
  try {
    const v = await redis.get(`party:${partyId}`);
    return v ? JSON.parse(v) : null;
  } catch { return null; }
}

function partyRoster(party) {
  const unique = new Map();
  for (const user of party.members.values()) if (user?.handle && !unique.has(user.handle)) unique.set(user.handle, user);
  return Array.from(unique.values());
}

function broadcastParty(partyId, party) {
  const members = partyRoster(party);
  io.to(partyId).emit("party:members", members.length);
  io.to(partyId).emit("party:roster", { hostHandle: party.hostHandle, members });
}

const PARTY_CAP = 30;

function removePartySocket(partyId, socketId) {
  const party = parties.get(partyId);
  if (!party) return;
  party.members.delete(socketId);
  if (party.stage?.delete(socketId)) {
    io.to(partyId).emit("rtc:peer-left", { sid: socketId });
    io.to(partyId).emit("rtc:stage-count", { count: party.stage.size, cap: 8 });
  }
  const members = partyRoster(party);
  // Ownership belongs to the host account, not a short-lived socket. This
  // keeps the host in charge while the persistent party dock reconnects.
  if (!members.length) { publicRemove(partyId); savePartyState(partyId, party); return; }
  broadcastParty(partyId, party);
  publicUpsert(partyId, party);
}

io.use(async (socket, next) => {
  socket.data.user = null;
  const token = socket.handshake.auth?.token;
  if (token && secretKey) {
    try {
      const { payload } = await jwtVerify(token, secretKey, { algorithms: ["HS256"] });
      if (payload?.handle) {
        socket.data.user = { handle: String(payload.handle).slice(0, 40), name: String(payload.name || payload.handle).slice(0, 60) };
      }
    } catch {} // bad/expired token -> guest
  }
  next();
});

// Verified identity, or the client's claim in DEV_TRUST mode. null = guest.
function identity(socket, claimed) {
  if (socket.data.user) return socket.data.user;
  if (DEV_TRUST && claimed?.handle) return { handle: String(claimed.handle).slice(0, 40), name: String(claimed.name || claimed.handle).slice(0, 60) };
  return null;
}

io.on("connection", (socket) => {
  // ---------- Presence (online + what they're watching) ----------
  socket.on("presence:hello", (user) => {
    const id = identity(socket, user);
    if (!id) return; // guests don't appear in presence
    const previous = presence.get(socket.id);
    presence.set(socket.id, { ...previous, handle: id.handle, name: id.name, presence: previous?.presence === "watching" ? "watching" : "online" });
    // Personal room for inbox updates, including DMs the viewer previously
    // removed from their visible conversation list. Verified handle only —
    // this room carries private dm:inbox and party:kicked events.
    socket.join("user:" + id.handle);
    mirrorPresence(presence.get(socket.id));
    io.emit("presence:update", presenceSnapshot());
  });
  // A panel can mount after another viewer has already announced what they
  // are watching. Return the current in-memory state on demand so it does
  // not have to wait for the next heartbeat or depend on Redis mirroring.
  socket.on("presence:request", () => {
    socket.emit("presence:update", presenceSnapshot());
  });
  // Accepts a plain slug (legacy) or { slug, party } — party set only when the
  // friend is in an actual watch party, so UIs can offer "Join" vs "Watch".
  socket.on("presence:watching", (data) => {
    const p = presence.get(socket.id);
    if (!p) return;
    const slug = typeof data === "string" ? data : data?.slug || null;
    const party = data && typeof data === "object" ? String(data.party || "").slice(0, 120) || null : null;
    p.presence = slug ? "watching" : "online";
    p.watching = slug ? String(slug).slice(0, 120) : null;
    p.party = slug ? party : null;
    mirrorPresence(p);
    io.emit("presence:update", presenceSnapshot());
  });

  // ---------- Watch parties (shared anchor only; personal settings stay local) ----------
  socket.on("party:join", async ({ partyId, user, guestName, visibility, video }) => {
    // Verified identity, or a link-invited guest with just a nickname — the
    // guest path is what lets an invitee watch along before signing up.
    let member = identity(socket, user);
    if (!member && guestName) {
      member = { handle: "g_" + socket.id.slice(0, 8), name: String(guestName).slice(0, 30) || "Guest", guest: true };
    }
    if (!partyId || !member) return;
    // Guests may enter a room created by a signed-in host, but must never be
    // able to mint a new room (and therefore become its accidental admin).
    const restored = !parties.has(partyId) ? await restorePartyState(partyId) : null;
    if (member.guest && !parties.has(partyId) && !restored) {
      socket.emit("party:join-denied", { partyId, reason: "This public party is no longer active." });
      return;
    }
    // Enforce the 30-viewer cap (rejoins under an existing handle are fine).
    const existing = parties.get(partyId);
    if (existing && !existing.members.has(socket.id)) {
      const roster = partyRoster(existing);
      if (roster.length >= PARTY_CAP && !roster.some((m) => m.handle === member.handle)) {
        socket.emit("party:full", { partyId, cap: PARTY_CAP });
        return;
      }
    }
    socket.join(partyId);
    if (!parties.has(partyId)) {
      const saved = restored || await restorePartyState(partyId);
      parties.set(partyId, {
        anchor: saved?.anchor || 0,
        isPlaying: saved?.isPlaying ?? true,
        // A restored party keeps its original host while the dock reconnects.
        hostHandle: saved?.hostHandle || member.handle,
        // Public listing requires a signed-in host — guests can't spam the rail.
        visibility: saved?.visibility || (visibility === "public" && !member.guest ? "public" : "private"),
        video: saved?.video || sanitizeVideo({ ...video, slug: video?.slug || partyId }) || { slug: partyId, title: "", thumbnail: "", youtubeId: "" },
        queue: saved?.queue || [],
        suggestions: saved?.suggestions || [],
        members: new Map(),
      });
    }
    const party = parties.get(partyId);
    party.members.set(socket.id, member);
    // Persist the listing before acknowledging room membership so a page
    // refresh immediately after party creation can discover the room.
    await savePartyState(partyId, party);
    broadcastParty(partyId, party);
    socket.emit("party:sync", { anchor: party.anchor, isPlaying: party.isPlaying });
    // Late joiners need the party's current video (it may have advanced past
    // the page they entered through) and the queue.
    socket.emit("party:video", { video: party.video });
    socket.emit("party:queue", { queue: party.queue || [] });
    socket.emit("party:suggestions", { suggestions: party.suggestions || [] });
  });

  // Any member (guests included) can suggest a video; the host approves.
  socket.on("party:suggest", ({ partyId, video }) => {
    const party = parties.get(partyId);
    const member = party?.members.get(socket.id);
    if (!party || !member) return;
    if ((party.suggestions?.length || 0) >= 20) return;
    const item = sanitizeVideo(video);
    if (!item?.youtubeId) return;
    if ((party.suggestions || []).some((s) => s.youtubeId === item.youtubeId) || (party.queue || []).some((q) => q.youtubeId === item.youtubeId)) return;
    item.id = "s" + Math.random().toString(36).slice(2, 10);
    item.by = member.name || member.handle;
    party.suggestions = [...(party.suggestions || []), item];
    io.to(partyId).emit("party:suggestions", { suggestions: party.suggestions });
    savePartyState(partyId, party);
  });
  socket.on("party:suggest-resolve", ({ partyId, id, accept }) => {
    const party = parties.get(partyId);
    if (!hostActor(party)) return;
    const item = (party.suggestions || []).find((s) => s.id === id);
    if (!item) return;
    party.suggestions = party.suggestions.filter((s) => s.id !== id);
    if (accept && (party.queue?.length || 0) < 50) {
      const queued = { ...item, id: "q" + Math.random().toString(36).slice(2, 10), addedBy: item.by };
      delete queued.by;
      party.queue = [...(party.queue || []), queued];
      io.to(partyId).emit("party:queue", { queue: party.queue });
    }
    io.to(partyId).emit("party:suggestions", { suggestions: party.suggestions });
    savePartyState(partyId, party);
  });
  // Host reorders the queue (move one step up/down).
  socket.on("party:queue-move", ({ partyId, id, dir }) => {
    const party = parties.get(partyId);
    if (!hostActor(party)) return;
    const queue = party.queue || [];
    const from = queue.findIndex((x) => x.id === id);
    const to = from + (dir < 0 ? -1 : 1);
    if (from < 0 || to < 0 || to >= queue.length) return;
    const next = [...queue];
    [next[from], next[to]] = [next[to], next[from]];
    party.queue = next;
    io.to(partyId).emit("party:queue", { queue: party.queue });
    savePartyState(partyId, party);
  });

  // ---------- Party playlist (host curates; playback advances for everyone) ----------
  // Host authority follows the verified identity, not a specific socket: the
  // host may act from another page (e.g. search) while the dock's iframe
  // holds their party membership.
  const hostActor = (party) => {
    if (!party) return null;
    const member = party.members.get(socket.id);
    if (member?.guest) return null;
    const handle = socket.data.user?.handle || member?.handle || presence.get(socket.id)?.handle;
    if (!handle || handle !== party.hostHandle) return null;
    return { handle, name: socket.data.user?.name || party.members.get(socket.id)?.name || handle };
  };
  socket.on("party:queue-add", ({ partyId, video }) => {
    const party = parties.get(partyId);
    const requester = hostActor(party);
    if (!requester) return;
    if ((party.queue?.length || 0) >= 50) return;
    const item = sanitizeVideo(video);
    if (!item?.youtubeId) return;
    item.id = "q" + Math.random().toString(36).slice(2, 10);
    item.addedBy = requester.name || requester.handle;
    party.queue = [...(party.queue || []), item];
    io.to(partyId).emit("party:queue", { queue: party.queue });
    savePartyState(partyId, party);
  });
  socket.on("party:queue-remove", ({ partyId, id }) => {
    const party = parties.get(partyId);
    if (!hostActor(party)) return;
    party.queue = (party.queue || []).filter((x) => x.id !== id);
    io.to(partyId).emit("party:queue", { queue: party.queue });
    savePartyState(partyId, party);
  });
  socket.on("party:play", ({ partyId, id }) => {
    const party = parties.get(partyId);
    if (!hostActor(party)) return;
    const item = (party.queue || []).find((x) => x.id === id);
    if (!item) return;
    party.queue = party.queue.filter((x) => x.id !== id);
    party.video = item;
    party.anchor = 0;
    party.isPlaying = true;
    io.to(partyId).emit("party:video", { video: party.video });
    io.to(partyId).emit("party:queue", { queue: party.queue });
    io.to(partyId).emit("party:sync", { anchor: 0, isPlaying: true });
    savePartyState(partyId, party);
  });
  socket.on("party:leave", (payload) => {
    const partyId = typeof payload === "string" ? payload : payload?.partyId;
    const abandonHost = Boolean(payload && typeof payload === "object" && payload.abandonHost);
    const party = parties.get(partyId);
    const wasHost = party?.members.get(socket.id)?.handle === party?.hostHandle;
    socket.leave(partyId);
    removePartySocket(partyId, socket.id);
    // Transfer ownership only when the host deliberately leaves the party.
    if (abandonHost && wasHost) {
      const active = parties.get(partyId);
      const members = active ? partyRoster(active) : [];
      const successor = members.find((user) => !user.guest) || members[0];
      if (active && successor) {
        active.hostHandle = successor.handle;
        broadcastParty(partyId, active);
        savePartyState(partyId, active);
      } else if (active) {
        parties.delete(partyId);
        publicRemove(partyId);
      }
    }
  });
  socket.on("party:host", ({ partyId, handle }) => {
    const party = parties.get(partyId);
    const requester = party?.members.get(socket.id);
    if (!party || requester?.handle !== party.hostHandle) return;
    if (!partyRoster(party).some((member) => member.handle === handle)) return;
    party.hostHandle = handle;
    broadcastParty(partyId, party);
    savePartyState(partyId, party);
  });
  socket.on("party:kick", ({ partyId, handle }) => {
    const party = parties.get(partyId);
    const requester = party?.members.get(socket.id);
    if (!party || requester?.handle !== party.hostHandle || handle === party.hostHandle) return;
    for (const [memberSocketId, member] of party.members) {
      if (member.handle !== handle) continue;
      io.sockets.sockets.get(memberSocketId)?.leave(partyId);
      removePartySocket(partyId, memberSocketId);
    }
    io.to("user:" + handle).emit("party:kicked", { partyId, by: requester.handle });
  });
  socket.on("party:anchor", ({ partyId, anchor, isPlaying }) => {
    const party = parties.get(partyId);
    if (!hostActor(party)) return;
    const safeAnchor = Math.max(0, Number(anchor) || 0);
    party.anchor = safeAnchor;
    party.isPlaying = Boolean(isPlaying);
    socket.to(partyId).emit("party:sync", { anchor: safeAnchor, isPlaying: party.isPlaying });
    savePartyState(partyId, party);
  });
  // Keep paused-but-open public rooms fresh in the discovery registry. Dead
  // rooms still age out after the host stops sending heartbeats.
  socket.on("party:heartbeat", ({ partyId }) => {
    const party = parties.get(partyId);
    if (!hostActor(party)) return;
    savePartyState(partyId, party);
  });

  // ---------- Party stage: P2P cam/mic (server only relays signaling) ----------
  // Media never touches this server — peers connect directly (WebRTC mesh).
  // The stage is capped because each publisher uploads to every other peer.
  const STAGE_CAP = 8;
  const stageBroadcast = (partyId, party) => io.to(partyId).emit("rtc:stage-count", { count: party.stage?.size || 0, cap: STAGE_CAP });
  const stageLeave = (partyId, sid) => {
    const party = parties.get(partyId);
    if (!party?.stage?.delete(sid)) return;
    io.to(partyId).emit("rtc:peer-left", { sid });
    stageBroadcast(partyId, party);
  };
  socket.on("rtc:join-stage", ({ partyId }) => {
    const party = parties.get(partyId);
    const member = party?.members.get(socket.id);
    if (!party || !member) return;
    if (!party.stage) party.stage = new Map();
    if (!party.stage.has(socket.id) && party.stage.size >= STAGE_CAP) {
      socket.emit("rtc:stage-full", { cap: STAGE_CAP });
      return;
    }
    // The newcomer initiates offers to everyone already on stage.
    const peers = [...party.stage.entries()].map(([sid, m]) => ({ sid, handle: m.handle, name: m.name }));
    party.stage.set(socket.id, member);
    socket.emit("rtc:peers", { peers });
    socket.to(partyId).emit("rtc:peer-joined", { sid: socket.id, handle: member.handle, name: member.name });
    stageBroadcast(partyId, party);
  });
  socket.on("rtc:leave-stage", ({ partyId }) => stageLeave(partyId, socket.id));
  socket.on("rtc:signal", ({ partyId, to, data }) => {
    const party = parties.get(partyId);
    // Relay strictly between two current stage members of the same party.
    if (!party?.stage?.has(socket.id) || !party.stage.has(to)) return;
    io.to(to).emit("rtc:signal", { from: socket.id, data });
  });

  // ---------- Timestamp reactions ----------
  socket.on("reaction:add", ({ videoSlug, reaction }) => {
    io.to("video:" + videoSlug).emit("reaction:new", { videoSlug, reaction });
    io.emit("reaction:new", { videoSlug, reaction });
  });
  socket.on("video:join", (videoSlug) => socket.join("video:" + videoSlug));

  // ---------- Live / stream chat + viewer counts ----------
  socket.on("live:join", async ({ slug }) => {
    const room = "live:" + slug;
    socket.join(room);
    if (!viewers.has(slug)) viewers.set(slug, new Set());
    viewers.get(slug).add(socket.id);
    const count = await liveCount(slug, 1);
    io.to(room).emit("live:viewers", count);
  });
  socket.on("live:leave", async ({ slug }) => {
    const room = "live:" + slug;
    socket.leave(room);
    viewers.get(slug)?.delete(socket.id);
    const count = await liveCount(slug, -1);
    io.to(room).emit("live:viewers", count);
  });
  socket.on("live:chat", ({ slug, line }) => io.to("live:" + slug).emit("live:chat", line));

  // ---------- Channel-Club text channels ----------
  socket.on("comm:join", (channel) => socket.join("comm:" + channel));
  socket.on("comm:message", ({ channel, line }) => io.to("comm:" + channel).emit("comm:message", line));

  // ---------- DMs / group chats ----------
  socket.on("dm:join", (thread) => socket.join("dm:" + thread));
  socket.on("dm:message", ({ thread, line, memberHandles = [] }) => {
    // Stamp the author with the verified identity so live relays can't
    // impersonate (the REST layer, the source of truth, already enforces this).
    if (socket.data.user && line) line.authorName = socket.data.user.handle;
    io.to("dm:" + thread).emit("dm:message", { thread, line });
    for (const handle of memberHandles) socket.to("user:" + handle).emit("dm:inbox", { thread });
  });
  socket.on("dm:update", ({ thread, type, line, lineId, memberHandles = [] }) => {
    io.to("dm:" + thread).emit("dm:update", { thread, type, line, lineId });
    for (const handle of memberHandles) socket.to("user:" + handle).emit("dm:inbox", { thread });
  });
  socket.on("dm:typing", ({ thread, typing }) => socket.to("dm:" + thread).emit("dm:typing", { thread, handle: socket.data.user?.handle || "Someone", typing: Boolean(typing) }));

  // Legacy generic chat room (kept for compatibility)
  socket.on("chat:room", (room) => socket.join(room));
  socket.on("chat:message", ({ room, line }) => io.to(room).emit("chat:message", line));

  socket.on("disconnect", async () => {
    const gone = presence.get(socket.id);
    presence.delete(socket.id);
    if (gone?.handle) clearPresence(gone.handle);
    for (const [partyId, party] of parties) {
      if (party.members.has(socket.id)) removePartySocket(partyId, socket.id);
    }
    for (const [slug, set] of viewers.entries()) {
      if (set.delete(socket.id)) {
        const count = await liveCount(slug, -1);
        io.to("live:" + slug).emit("live:viewers", count);
      }
    }
    io.emit("presence:update", presenceSnapshot());
  });
});

server.listen(PORT, "0.0.0.0", () => console.log(`✓ YouToo realtime server listening on 0.0.0.0:${PORT}`))
