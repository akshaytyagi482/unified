export const runtime = "nodejs";

import { getSession } from "@/lib/auth";
import { createNotification } from "@/lib/notify";

// The kicked user's authenticated browser persists the server's private event.
export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const { by, partyUrl } = await req.json().catch(() => ({}));
  const host = String(by || "the host").replace(/[^a-z0-9_]/gi, "").slice(0, 40) || "the host";
  await createNotification({ toHandle: session.handle, kind: "party", text: `You were removed from a watch party by @${host}.`, link: String(partyUrl || "/watch").slice(0, 300) });
  return Response.json({ ok: true });
}
