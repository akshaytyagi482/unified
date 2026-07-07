export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import crypto from "crypto";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { sendMail } from "@/lib/mail";
import { logger } from "@/lib/logger";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function POST(req) {
  const { email } = await req.json().catch(() => ({}));
  const addr = String(email || "").toLowerCase().trim();
  const rl = await rateLimit(`forgot:${addr || "anon"}`, 5, 900);
  if (!rl.allowed) return Response.json({ ok: true }); // silently rate-limit
  const conn = await connectDB();
  if (conn && addr) {
    try {
      const User = (await import("@/models/User")).default;
      const user = await User.findOne({ email: addr });
      if (user) {
        user.resetToken = crypto.randomBytes(24).toString("hex");
        user.resetTokenExp = new Date(Date.now() + 3600 * 1000);
        await user.save();
        await sendMail({ to: addr, subject: "Reset your YouToo password", text: `Reset your password:\n${SITE}/reset?token=${user.resetToken}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.` });
      }
    } catch (e) { logger.error("forgot failed", { msg: e?.message }); }
  }
  return Response.json({ ok: true }); // always ok — don't reveal account existence
}
