export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { hashPassword, verifyPassword } from "@/lib/password";

/**
 * Change password while signed in. Requires the current password when one is
 * set; Google-only accounts (no passwordHash) may set their first password
 * without one.
 */
export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const rl = await rateLimit(`pwchange:${session.handle}`, 5, 300);
  if (!rl.allowed) return Response.json({ ok: false, error: "Too many attempts. Try again in a few minutes." }, { status: 429 });

  const b = await req.json().catch(() => ({}));
  const next = String(b.next || "");
  if (next.length < 8) return Response.json({ ok: false, error: "New password must be at least 8 characters." }, { status: 400 });

  const conn = await connectDB();
  if (!conn) return Response.json({ ok: false, error: "Password change is unavailable in this environment." }, { status: 503 });
  const User = (await import("@/models/User")).default;
  const user = await User.findOne({ handle: session.handle });
  if (!user) return Response.json({ ok: false, error: "Account not found." }, { status: 404 });
  if (user.passwordHash && !verifyPassword(String(b.current || ""), user.passwordHash)) {
    return Response.json({ ok: false, error: "Current password is incorrect." }, { status: 403 });
  }
  user.passwordHash = hashPassword(next);
  await user.save();
  return Response.json({ ok: true });
}
