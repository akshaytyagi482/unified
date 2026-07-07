/**
 * Security-critical: we NEVER embed a user-supplied URL directly. We accept a
 * link, verify it points at a known YouTube host, extract the 11-char video id,
 * validate the id against a strict charset, and then reconstruct the embed URL
 * OURSELVES. Anything else is rejected — no arbitrary iframes, no injection.
 */
const HOSTS = new Set([
  "youtube.com", "www.youtube.com", "m.youtube.com",
  "youtu.be", "www.youtu.be",
  "youtube-nocookie.com", "www.youtube-nocookie.com",
]);
const ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function parseYouTubeId(input) {
  if (!input) return null;
  const raw = String(input).trim();
  if (ID_RE.test(raw)) return raw; // already a bare id
  let url;
  try { url = new URL(raw.includes("://") ? raw : "https://" + raw); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!HOSTS.has(url.hostname.toLowerCase())) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  let id = null;
  if (url.hostname.toLowerCase().endsWith("youtu.be")) id = parts[0];
  else if (url.pathname === "/watch") id = url.searchParams.get("v");
  else if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live" || parts[0] === "v") id = parts[1];
  if (!id || !ID_RE.test(id)) return null;
  return id;
}

export function ytEmbedUrl(id) { return `https://www.youtube.com/embed/${id}`; }
export function ytThumb(id) { return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; }
export function ytWatchUrl(id) { return `https://www.youtube.com/watch?v=${id}`; }
export function ytSlug(id) { return parseYouTubeId(id); }

// Placeholder public, embeddable, Creative-Commons video used for seed demo
// rows only. Real content comes from user-pasted links.
export const DEFAULT_YT_ID = "aqz-KE-bpKQ";
