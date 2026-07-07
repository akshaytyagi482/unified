export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { connectDB } from "@/lib/mongodb";
import { setSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

export async function POST(req) {
  const { token, password } = await req.json().catch(() => ({}));
  if (!token) return Response.json({ ok: false, error: "Missing token." }, { status: 400 });
  if (String(password || "").length < 8) return Response.json({ ok: false, error: "Use a password of at least 8 characters." }, { status: 400 });
  const conn = await connectDB();
  if (!conn) return Response.json({ ok: false, error: "Reset unavailable in this environment." }, { status: 503 });
  const User = (await import("@/models/User")).default;
  const user = await User.findOne({ resetToken: token, resetTokenExp: { $gt: new Date() } });
  if (!user) return Response.json({ ok: false, error: "This link is invalid or has expired." }, { status: 400 });
  user.passwordHash = hashPassword(password);
  user.resetToken = undefined; user.resetTokenExp = undefined;
  await user.save();
  await setSession({ handle: user.handle, name: user.name });
  return Response.json({ ok: true });
}
