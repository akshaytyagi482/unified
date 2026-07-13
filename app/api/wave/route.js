export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { rateLimit } from "@/lib/redis";
import { isBanned, isBlockedBetween } from "@/lib/blocks";
import { createNotification } from "@/lib/notify";

/**
 * 👋 Wave at a friend who's watching the same video — a light nudge that
 * lands in their notifications with a link back to the video.
 */
export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`wave:${session.handle}`, 10, 60);
  if (!rl.allowed) return Response.json({ ok: false, error: "Easy on the waving." }, { status: 429 });

  const b = await req.json().catch(() => ({}));
  const toHandle = String(b.toHandle || "").toLowerCase().replace(/^@/, "").trim().slice(0, 20);
  const slug = String(b.slug || "").slice(0, 120);
  const title = String(b.title || "").slice(0, 80);
  if (!toHandle || toHandle === session.handle) return Response.json({ ok: false, error: "Pick a friend to wave at." }, { status: 400 });
  if (await isBlockedBetween(session.handle, toHandle)) return Response.json({ ok: false, error: "You can't wave at this user." }, { status: 403 });

  await createNotification({
    toHandle,
    kind: "friend",
    text: `👋 @${session.handle} waved at you${title ? ` while watching "${title}"` : ""}`,
    link: slug ? `/watch/${slug}` : "/",
  });
  return Response.json({ ok: true });
}
