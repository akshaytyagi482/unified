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

const PORT = process.env.PORT || process.env.SOCKET_PORT || 4000;
const REDIS_URL = process.env.REDIS_URL;

// Comma-separated allow-list (e.g. "https://youtoo.example"). "*" stays the
// dev default so local setups keep working with zero config.
const ORIGINS = (process.env.SOCKET_CORS_ORIGIN || "*").split(",").map((s) => s.trim()).filter(Boolean);
const corsOrigin = ORIGINS.includes("*") ? "*" : ORIGINS;

const app = express();
app.use(cors({ origin: corsOrigin }));
app.get("/health", (_req, res) => res.json({ ok: true, service: "youtoo-realtime", redis: Boolean(REDIS_URL) }));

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
  try {
    await redis.set(
      `presence:${user.handle}`,
      JSON.stringify({ handle: user.handle, name: user.name || user.handle, presence: user.presence || "online", watching: user.watching || null, ts: Date.now() }),
      "EX", 45
    );
  } catch {}
}
async function clearPresence(handle) {
  if (!redis || !handle) return;
  // Another tab may still be connected under the same handle.
  for (const p of presence.values()) if (p?.handle === handle) return;
  try { await redis.del(`presence:${handle}`); } catch {}
}
async function savePartyState(partyId, party) {
  if (!redis) return;
  try {
    await redis.set(`party:${partyId}`, JSON.stringify({ anchor: party.anchor, isPlaying: party.isPlaying, hostHandle: party.hostHandle, updatedAt: Date.now() }), "EX", 60 * 60 * 6);
  } catch {}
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

function removePartySocket(partyId, socketId) {
  const party = parties.get(partyId);
  if (!party) return;
  party.members.delete(socketId);
  const members = partyRoster(party);
  if (!members.length) { parties.delete(partyId); return; }
  if (!members.some((user) => user.handle === party.hostHandle)) party.hostHandle = members[0].handle;
  broadcastParty(partyId, party);
}

io.on("connection", (socket) => {
  // ---------- Presence (online + what they're watching) ----------
  socket.on("presence:hello", (user) => {
    const previous = presence.get(socket.id);
    presence.set(socket.id, { ...previous, ...user, presence: previous?.presence === "watching" ? "watching" : "online" });
    // Personal room for inbox updates, including DMs the viewer previously
    // removed from their visible conversation list.
    if (user?.handle) socket.join("user:" + user.handle);
    mirrorPresence(presence.get(socket.id));
    io.emit("presence:update", Array.from(presence.values()));
  });
  socket.on("presence:watching", (videoSlug) => {
    const p = presence.get(socket.id);
    if (p) {
      p.presence = videoSlug ? "watching" : "online";
      p.watching = videoSlug || null;
      mirrorPresence(p);
      io.emit("presence:update", Array.from(presence.values()));
    }
  });

  // ---------- Watch parties (shared anchor only; personal settings stay local) ----------
  socket.on("party:join", async ({ partyId, user }) => {
    const current = presence.get(socket.id);
    const member = { handle: String(user?.handle || current?.handle || "").slice(0, 40), name: String(user?.name || current?.name || "Guest").slice(0, 60) };
    if (!partyId || !member.handle) return;
    socket.join(partyId);
    if (!parties.has(partyId)) {
      const saved = await restorePartyState(partyId);
      parties.set(partyId, { anchor: saved?.anchor || 0, isPlaying: saved?.isPlaying ?? true, hostHandle: member.handle, members: new Map() });
    }
    const party = parties.get(partyId);
    party.members.set(socket.id, member);
    broadcastParty(partyId, party);
    savePartyState(partyId, party);
    socket.emit("party:sync", { anchor: party.anchor, isPlaying: party.isPlaying });
  });
  socket.on("party:leave", (partyId) => {
    socket.leave(partyId);
    removePartySocket(partyId, socket.id);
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
    if (!party) return;
    party.anchor = anchor;
    party.isPlaying = isPlaying;
    socket.to(partyId).emit("party:sync", { anchor, isPlaying });
    savePartyState(partyId, party);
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
    io.to("dm:" + thread).emit("dm:message", { thread, line });
    for (const handle of memberHandles) socket.to("user:" + handle).emit("dm:inbox", { thread });
  });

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
    io.emit("presence:update", Array.from(presence.values()));
  });
});

server.listen(PORT, "0.0.0.0", () => console.log(`✓ YouToo realtime server listening on 0.0.0.0:${PORT}`))
