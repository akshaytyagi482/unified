export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { listPublicParties } from "@/lib/redis";

/** Public watch parties happening right now — anyone can jump in. */
export async function GET() {
  const parties = await listPublicParties();
  return Response.json({ ok: true, parties });
}
