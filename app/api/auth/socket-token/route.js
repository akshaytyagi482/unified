export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession, signSocketToken } from "@/lib/auth";

/**
 * The session JWT lives in an httpOnly cookie the client can't read, so the
 * socket client fetches this short-lived (1h) token to authenticate its
 * handshake. socket.io re-invokes its auth callback on reconnect, which
 * re-fetches a fresh token here.
 */
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const token = await signSocketToken({ handle: session.handle, name: session.name });
  return Response.json({ ok: true, token });
}
