/**
 * A stable, privacy-preserving request identifier for anonymous abuse controls.
 * Hosting platforms append the original client address to x-forwarded-for.
 */
export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";

  // Bound the value before it becomes part of a Redis key if a direct client
  // sends a deliberately oversized header.
  return ip.slice(0, 64);
}

export function searchRateLimitResponse() {
  return Response.json(
    { ok: false, error: "Too many searches. Please wait a minute and try again." },
    { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } }
  );
}
