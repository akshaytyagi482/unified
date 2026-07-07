export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { setSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { verifyPassword } from "@/lib/password";
import * as seed from "@/lib/seedData";

export async function POST(req) {
  const { handle, password } = await req.json().catch(() => ({}));
  const id = String(handle || "").toLowerCase().trim();
  if (!id) return Response.json({ ok: false, error: "Enter your handle." }, { status: 400 });

  const rl = await rateLimit(`login:${id}`, 8, 300); // 8 attempts / 5 min per handle
  if (!rl.allowed)
    return Response.json({ ok: false, error: "Too many attempts. Try again in a few minutes." }, { status: 429 });

  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const user = await User.findOne({ handle: id }).lean();
    // Generic message either way — don't reveal whether the handle exists.
    if (!user || !user.passwordHash || !verifyPassword(password || "", user.passwordHash)) {
      return Response.json({ ok: false, error: "Invalid handle or password." }, { status: 401 });
    }
    await setSession({ handle: user.handle, name: user.name });
    return Response.json({ ok: true, user: { handle: user.handle, name: user.name } });
  }

  // No database: dev-only convenience so the app is explorable without infra.
  if (process.env.NODE_ENV === "production")
    return Response.json({ ok: false, error: "Login is unavailable (no database configured)." }, { status: 503 });
  const u = seed.users.find((x) => x.handle === id) || { handle: id, name: id };
  await setSession({ handle: u.handle, name: u.name });
  return Response.json({ ok: true, user: { handle: u.handle, name: u.name }, dev: true });
}
