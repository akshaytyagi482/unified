/**
 * Redis layer — shared state + fan-out + limits.
 *
 * Backs presence, watch-party position, live viewer counts, rate limiting,
 * caching and (in server/socket.js) the Socket.IO adapter. With no REDIS_URL
 * every helper transparently uses in-process Maps, so dev/build work offline
 * (single-instance only). Set REDIS_URL to scale horizontally.
 */
import Redis from "ioredis";

let client = null;
let tried = false;
const mem = { presence: new Map(), party: new Map(), counter: new Map(), rate: new Map() };

export function getRedis() {
  if (tried) return client;
  tried = true;
  const url = process.env.REDIS_URL;
  if (!url) return null;
  try {
    client = new Redis(url, { maxRetriesPerRequest: 2, lazyConnect: false });
    client.on("error", (e) => console.warn("[youtoo] Redis error:", e.message));
  } catch (e) {
    console.warn("[youtoo] Redis init failed, using in-memory:", e.message);
    client = null;
  }
  return client;
}

/* ---------- presence (online + what they're watching) ---------- */
export async function setPresence(userId, data, ttlSec = 45) {
  const r = getRedis();
  const payload = JSON.stringify({ ...data, ts: Date.now() });
  if (r) return r.set(`presence:${userId}`, payload, "EX", ttlSec);
  mem.presence.set(userId, { payload, exp: Date.now() + ttlSec * 1000 });
}
export async function getPresence(userId) {
  const r = getRedis();
  if (r) {
    const v = await r.get(`presence:${userId}`);
    return v ? JSON.parse(v) : null;
  }
  const e = mem.presence.get(userId);
  if (!e || e.exp < Date.now()) return null;
  return JSON.parse(e.payload);
}
export async function listPresence(userIds = []) {
  const out = {};
  for (const id of userIds) out[id] = await getPresence(id);
  return out;
}

/* ---------- watch-party authoritative playback state ---------- */
export async function setPartyState(partyId, state) {
  const r = getRedis();
  const payload = JSON.stringify({ ...state, updatedAt: Date.now() });
  if (r) return r.set(`party:${partyId}`, payload, "EX", 60 * 60 * 6);
  mem.party.set(partyId, payload);
}
export async function getPartyState(partyId) {
  const r = getRedis();
  if (r) {
    const v = await r.get(`party:${partyId}`);
    return v ? JSON.parse(v) : null;
  }
  const v = mem.party.get(partyId);
  return v ? JSON.parse(v) : null;
}

/* ---------- public watch parties (home page "live now" rail) ---------- */
// Written by server/socket.mjs into the parties:public hash; entries carry
// updatedAt so stale leftovers from a crashed socket server age out here.
export async function listPublicParties({ maxAgeMs = 10 * 60 * 1000, limit = 8 } = {}) {
  return (await getPublicPartyListing({ maxAgeMs, limit })).parties;
}

/** Read the live registry with availability kept separate from an empty list. */
export async function getPublicPartyListing({ maxAgeMs = 10 * 60 * 1000, limit = 8 } = {}) {
  const r = getRedis();
  if (!r) return { available: false, parties: [] };
  try {
    const raw = await r.hgetall("parties:public");
    const parties = filterPublicPartyEntries(Object.values(raw || {}), { maxAgeMs, limit });
    return { available: true, parties };
  } catch {
    return { available: false, parties: [] };
  }
}

export function filterPublicPartyEntries(entries, { maxAgeMs = 10 * 60 * 1000, limit = 8, now = Date.now() } = {}) {
  return entries
    .map((entry) => { try { return typeof entry === "string" ? JSON.parse(entry) : entry; } catch { return null; } })
    .filter((party) => {
      if (!party || !Number.isFinite(Number(party.updatedAt)) || Number(party.updatedAt) <= 0) return false;
      const age = now - Number(party.updatedAt);
      return age >= 0 && age < maxAgeMs && Number(party.members) > 0;
    })
    .sort((a, b) => Number(b.members) - Number(a.members))
    .slice(0, limit);
}

/* ---------- counters (live viewers, bounty votes, achievement progress) ---------- */
export async function incrCounter(key, delta = 1) {
  const r = getRedis();
  if (r) return r.incrby(`count:${key}`, delta);
  const n = (mem.counter.get(key) || 0) + delta;
  mem.counter.set(key, n);
  return n;
}
export async function getCounter(key) {
  const r = getRedis();
  if (r) return Number((await r.get(`count:${key}`)) || 0);
  return mem.counter.get(key) || 0;
}

/* ---------- fixed-window rate limit ---------- */
export async function rateLimit(key, limit = 20, windowSec = 10) {
  const r = getRedis();
  if (r) {
    const k = `rl:${key}`;
    const n = await r.incr(k);
    if (n === 1) await r.expire(k, windowSec);
    return { allowed: n <= limit, remaining: Math.max(0, limit - n) };
  }
  const now = Date.now();
  const e = mem.rate.get(key);
  if (!e || e.reset < now) {
    mem.rate.set(key, { count: 1, reset: now + windowSec * 1000 });
    return { allowed: true, remaining: limit - 1 };
  }
  e.count += 1;
  return { allowed: e.count <= limit, remaining: Math.max(0, limit - e.count) };
}
