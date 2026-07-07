export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { connectDB } from "@/lib/mongodb";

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
