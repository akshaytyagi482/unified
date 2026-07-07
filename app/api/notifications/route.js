export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { runtimeNotifications } from "@/lib/runtimeStore";

export async function GET() {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const N = (await import("@/models/Notification")).default;
    const rows = await N.find({ toHandle: s.handle }).sort({ createdAt: -1 }).limit(30).lean();
    const items = rows.map((r) => ({ id: String(r._id), kind: r.kind, text: r.text, link: r.link, read: r.read, at: r.createdAt }));
    return Response.json({ ok: true, items, unread: items.filter((i) => !i.read).length });
  }
  const items = runtimeNotifications.filter((n) => n.toHandle === s.handle).slice(0, 30);
  return Response.json({ ok: true, items, unread: items.filter((i) => !i.read).length });
}

export async function POST(req) {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const { action, id } = await req.json().catch(() => ({}));
  const conn = await connectDB();
  if (conn) {
    const N = (await import("@/models/Notification")).default;
    if (action === "readall") await N.updateMany({ toHandle: s.handle, read: false }, { read: true });
    else if (id) await N.updateOne({ _id: id, toHandle: s.handle }, { read: true });
    return Response.json({ ok: true });
  }
  runtimeNotifications.forEach((n) => { if (n.toHandle === s.handle && (action === "readall" || n.id === id)) n.read = true; });
  return Response.json({ ok: true });
}
