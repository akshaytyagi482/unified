export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { blocksFor } from "@/lib/runtimeStore";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const me = await User.findOne({ handle: session.handle }).select("blocked").lean();
    return Response.json({ ok: true, blocked: me?.blocked || [] });
  }
  return Response.json({ ok: true, blocked: [...blocksFor(session.handle)] });
}

export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const { handle } = await req.json().catch(() => ({}));
  const target = String(handle || "").toLowerCase().replace(/^@/, "").trim();
  if (!target || target === session.handle) return Response.json({ ok: false, error: "Bad handle." }, { status: 400 });
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const me = await User.findOne({ handle: session.handle });
    if (!me) return Response.json({ ok: false, error: "not found" }, { status: 404 });
    const has = (me.blocked || []).includes(target);
    me.blocked = has ? me.blocked.filter((h) => h !== target) : [...(me.blocked || []), target];
    await me.save();
    return Response.json({ ok: true, blocked: !has });
  }
  const set = blocksFor(session.handle);
  const has = set.has(target); has ? set.delete(target) : set.add(target);
  return Response.json({ ok: true, blocked: !has });
}
