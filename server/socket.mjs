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

const app = express();
app.use(cors());
app.get("/health", (_req, res) => res.json({ ok: true, service: "youtoo-realtime", redis: Boolean(REDIS_URL) }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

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
const parties = new Map(); // partyId -> { anchor, isPlaying, members:Set }
const viewers = new Map(); // slug -> Set(socketId)  (local viewer count fallback)

async function liveCount(slug, delta) {
  if (redis) return Math.max(0, await redis.incrby(`count:live:${slug}`, delta));
  const set = viewers.get(slug) || new Set();
  return set.size;
}

io.on("connection", (socket) => {
  // ---------- Presence (online + what they're watching) ----------
  socket.on("presence:hello", (user) => {
    const previous = presence.get(socket.id);
    presence.set(socket.id, { ...previous, ...user, presence: previous?.presence === "watching" ? "watching" : "online" });
    // Personal room for inbox updates, including DMs the viewer previously
    // removed from their visible conversation list.
    if (user?.handle) socket.join("user:" + user.handle);
    io.emit("presence:update", Array.from(presence.values()));
  });
  socket.on("presence:watching", (videoSlug) => {
    const p = presence.get(socket.id);
    if (p) {
      p.presence = videoSlug ? "watching" : "online";
      p.watching = videoSlug || null;
      io.emit("presence:update", Array.from(presence.values()));
    }
  });

  // ---------- Watch parties (shared anchor only; personal settings stay local) ----------
  socket.on("party:join", ({ partyId, user }) => {
    socket.join(partyId);
    if (!parties.has(partyId)) parties.set(partyId, { anchor: 0, isPlaying: true, members: new Set() });
    parties.get(partyId).members.add(socket.id);
    io.to(partyId).emit("party:members", parties.get(partyId).members.size);
    socket.emit("party:sync", { anchor: parties.get(partyId).anchor, isPlaying: parties.get(partyId).isPlaying });
  });
  socket.on("party:leave", (partyId) => {
    socket.leave(partyId);
    const party = parties.get(partyId);
    if (!party) return;
    party.members.delete(socket.id);
    io.to(partyId).emit("party:members", party.members.size);
    if (party.members.size === 0) parties.delete(partyId);
  });
  socket.on("party:anchor", ({ partyId, anchor, isPlaying }) => {
    const party = parties.get(partyId);
    if (!party) return;
    party.anchor = anchor;
    party.isPlaying = isPlaying;
    socket.to(partyId).emit("party:sync", { anchor, isPlaying });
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
    presence.delete(socket.id);
    for (const party of parties.values()) party.members.delete(socket.id);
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
