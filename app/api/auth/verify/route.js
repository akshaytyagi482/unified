export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import crypto from "crypto";
import { connectDB } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/lib/redis";
import { sendMail } from "@/lib/mail";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

// Resend the verification email for the signed-in account.
export async function POST() {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const rl = await rateLimit(`verify-resend:${session.handle}`, 3, 900);
  if (!rl.allowed) return Response.json({ ok: false, error: "Try again in a few minutes." }, { status: 429 });
  const conn = await connectDB();
  if (!conn) return Response.json({ ok: false, error: "Verification unavailable in this environment." }, { status: 503 });
  const User = (await import("@/models/User")).default;
  const user = await User.findOne({ handle: session.handle });
  if (!user?.email) return Response.json({ ok: false, error: "No email on this account." }, { status: 400 });
  if (user.emailVerified) return Response.json({ ok: true, alreadyVerified: true });
  user.verifyToken = crypto.randomBytes(24).toString("hex");
  user.verifyTokenExp = new Date(Date.now() + 24 * 3600 * 1000);
  await user.save();
  try {
    await sendMail({ to: user.email, subject: "Verify your YouToo email", text: `Hi @${user.handle},\n\nConfirm your email:\n${SITE}/verify?token=${user.verifyToken}\n\nThis link expires in 24 hours.` });
  } catch {}
  return Response.json({ ok: true });
}

export async function GET(req) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return Response.json({ ok: false, error: "Missing token." }, { status: 400 });
  const conn = await connectDB();
  if (!conn) return Response.json({ ok: false, error: "Verification unavailable in this environment." }, { status: 503 });
  const User = (await import("@/models/User")).default;
  const user = await User.findOne({ verifyToken: token, verifyTokenExp: { $gt: new Date() } });
  if (!user) return Response.json({ ok: false, error: "This link is invalid or has expired." }, { status: 400 });
  user.emailVerified = true; user.verifyToken = undefined; user.verifyTokenExp = undefined;
  await user.save();
  return Response.json({ ok: true });
}
