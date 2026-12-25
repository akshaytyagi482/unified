import { renderSlot } from "../../../sponsor-site/slots.mjs";

// The app-origin fallback stays opaque. Cookie-dependent formats require
// the dedicated site and must never run as an origin-bearing YouToo frame.
export async function GET(request, { params }) {
  const { slot } = await params;
  const html = renderSlot(slot);
  if (!html || slot === "native" || slot === "offers") {
    return new Response(null, { status: 404 });
  }
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
