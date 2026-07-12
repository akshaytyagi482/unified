export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { runtimeReports } from "@/lib/runtimeStore";

async function adminCheck(handle) {
  // Bootstrap admins from env so the first admin doesn't require hand-editing
  // the database: ADMIN_HANDLES="alice,bob"
  const envAdmins = (process.env.ADMIN_HANDLES || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (envAdmins.includes(handle)) return { admin: true, dev: false };
  const conn = await connectDB();
  if (!conn) return { admin: true, dev: true }; // dev: owner can view locally
  const User = (await import("@/models/User")).default;
  const u = await User.findOne({ handle }).select("isAdmin").lean();
  return { admin: !!u?.isAdmin, dev: false };
}

export async function GET() {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const { admin, dev } = await adminCheck(s.handle);
  if (!admin) return Response.json({ ok: false, error: "Admins only." }, { status: 403 });
  const conn = await connectDB();
  if (conn) {
    const R = (await import("@/models/Report")).default;
    const rows = await R.find().sort({ createdAt: -1 }).limit(100).lean();
    return Response.json({ ok: true, dev, reports: rows.map((r) => ({ id: String(r._id), targetType: r.targetType, targetId: r.targetId, context: r.context, reason: r.reason, byHandle: r.byHandle, resolved: r.resolved, at: r.createdAt })) });
  }
  return Response.json({ ok: true, dev: true, reports: runtimeReports.map((r, i) => ({ id: "r" + i, ...r })) });
}

export async function PATCH(req) {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const { admin } = await adminCheck(s.handle);
  if (!admin) return Response.json({ ok: false, error: "Admins only." }, { status: 403 });
  const { id, resolved } = await req.json().catch(() => ({}));
  const conn = await connectDB();
  if (conn) { const R = (await import("@/models/Report")).default; await R.updateOne({ _id: id }, { resolved: resolved !== false }); return Response.json({ ok: true }); }
  const idx = parseInt(String(id).replace("r", ""), 10);
  if (runtimeReports[idx]) runtimeReports[idx].resolved = resolved !== false;
  return Response.json({ ok: true });
}

// POST — enforcement actions:
//   { action: "ban"|"unban", handle }
//   { action: "takedown", targetType, targetId, context }
export async function POST(req) {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const { admin } = await adminCheck(s.handle);
  if (!admin) return Response.json({ ok: false, error: "Admins only." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const conn = await connectDB();

  if (b.action === "ban" || b.action === "unban") {
    const handle = String(b.handle || "").toLowerCase().replace(/^@/, "").trim();
    if (!handle) return Response.json({ ok: false, error: "Handle required." }, { status: 400 });
    if (handle === s.handle) return Response.json({ ok: false, error: "You can't ban yourself." }, { status: 400 });
    if (conn) {
      const User = (await import("@/models/User")).default;
      const r = await User.updateOne({ handle }, { $set: { banned: b.action === "ban" } });
      if (!r.matchedCount) return Response.json({ ok: false, error: "User not found." }, { status: 404 });
    } else {
      const { runtimeBans } = await import("@/lib/runtimeStore");
      if (b.action === "ban") runtimeBans.add(handle); else runtimeBans.delete(handle);
    }
    return Response.json({ ok: true, action: b.action, handle });
  }

  if (b.action === "takedown") {
    const targetType = String(b.targetType || "");
    const targetId = String(b.targetId || "");
    const context = String(b.context || "");
    if (!targetType || !targetId) return Response.json({ ok: false, error: "Target required." }, { status: 400 });
    if (!conn) return Response.json({ ok: false, error: "Takedown needs a database (dev content is in-memory)." }, { status: 503 });
    try {
      if (targetType === "comment") {
        const Comment = (await import("@/models/Comment")).default;
        await Comment.deleteMany({ $or: [{ _id: targetId }, { parent: targetId }] });
      } else if (targetType === "thread") {
        const Club = (await import("@/models/Club")).default;
        await Club.updateOne({ slug: context }, { $pull: { threads: { _id: targetId } } });
      } else if (targetType === "fanart") {
        const Club = (await import("@/models/Club")).default;
        await Club.updateOne({ slug: context }, { $pull: { fanArt: { _id: targetId } } });
      } else if (targetType === "bounty") {
        const Bounty = (await import("@/models/Bounty")).default;
        await Bounty.deleteOne({ _id: targetId });
      } else if (targetType === "video") {
        const Video = (await import("@/models/Video")).default;
        await Video.deleteOne({ slug: targetId });
      } else if (targetType === "message") {
        // context = conversation id, targetId = line id
        const Message = (await import("@/models/Message")).default;
        const t = await Message.findById(context);
        if (t) { t.lines = (t.lines || []).filter((l) => String(l.id || l._id) !== targetId); t.markModified("lines"); await t.save(); }
      } else {
        return Response.json({ ok: false, error: "Can't take down this target type." }, { status: 400 });
      }
    } catch (e) {
      return Response.json({ ok: false, error: "Takedown failed: " + (e?.message || "unknown") }, { status: 500 });
    }
    return Response.json({ ok: true, action: "takedown", targetType, targetId });
  }

  return Response.json({ ok: false, error: "unknown action" }, { status: 400 });
}
