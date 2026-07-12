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
