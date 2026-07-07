export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { logger } from "@/lib/logger";

// Basic SSRF guard: only public https hosts, no IPs / private ranges.
function isBlockedHost(host) {
  if (!host) return true;
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (h === "::1" || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) {
    const p = h.split(".").map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    return true; // block bare IPs generally
  }
  if (!h.includes(".")) return true; // require a dotted domain
  return false;
}

export async function GET(req) {
  const src = new URL(req.url).searchParams.get("src");
  if (!src) return new Response("missing src", { status: 400 });
  let u;
  try { u = new URL(src); } catch { return new Response("bad url", { status: 400 }); }
  if (u.protocol !== "https:") return new Response("https only", { status: 400 });
  if (isBlockedHost(u.hostname)) return new Response("blocked host", { status: 400 });

  try {
    const ac = new AbortController();
    const to = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(u.toString(), { redirect: "error", signal: ac.signal, headers: { "User-Agent": "YouToo-Image-Proxy" } });
    clearTimeout(to);
    if (!r.ok) return new Response("upstream error", { status: 502 });
    const ct = r.headers.get("content-type") || "";
    if (!ct.startsWith("image/")) return new Response("not an image", { status: 415 });
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 5 * 1024 * 1024) return new Response("too large", { status: 413 });
    return new Response(buf, { status: 200, headers: { "Content-Type": ct, "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" } });
  } catch (e) {
    logger.error("img proxy failed", { host: u.hostname, msg: e?.message });
    return new Response("fetch failed", { status: 502 });
  }
}
