export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getPublicPartyListing } from "@/lib/redis";

/** Public watch parties happening right now — anyone can jump in. */
export async function GET() {
  const { available, parties } = await getPublicPartyListing();
  if (!available) return Response.json({ ok: false, error: "Party discovery is temporarily unavailable.", parties: [] }, { status: 503 });
  return Response.json({ ok: true, parties });
}
