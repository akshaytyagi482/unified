export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { runtimeThreads } from "@/lib/runtimeStore";

const preview = (t) => {
  const last = t.lines?.[t.lines.length - 1];
  const text = !last ? "" : last.kind === "video" ? "📺 shared a video" : last.kind === "sticker" ? "🏷 sticker" : last.body;
  return { id: t.id || String(t._id), kind: t.kind, title: t.title, memberHandles: t.memberHandles || [], members: (t.memberHandles || []).length, preview: text };
};

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const T = (await import("@/models/Message")).default;
    const rows = await T.find({ memberHandles: session.handle }).sort({ updatedAt: -1 }).lean();
    return Response.json({ ok: true, conversations: rows.map(preview) });
  }
  const mine = runtimeThreads.filter((t) => (t.memberHandles || []).includes(session.handle));
  return Response.json({ ok: true, conversations: mine.map(preview) });
}

// POST { kind:"group"|"dm", title?, toHandle? }
export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const kind = b.kind === "dm" ? "dm" : "group";
  const title = kind === "dm" ? String(b.toHandle || "").slice(0, 40) : String(b.title || "New group").slice(0, 60);
  const members = kind === "dm" ? [session.handle, String(b.toHandle || "").toLowerCase()].filter(Boolean) : [session.handle];

  const conn = await connectDB();
  if (conn) {
    const T = (await import("@/models/Message")).default;
    if (kind === "dm" && members.length === 2) {
      const existing = await T.findOne({ kind: "dm", memberHandles: { $all: members, $size: 2 } });
      if (existing) return Response.json({ ok: true, id: String(existing._id) });
    }
    const doc = await T.create({ kind, title, memberHandles: members, capacity: 30, lines: [] });
    return Response.json({ ok: true, id: String(doc._id) });
  }
  if (kind === "dm" && members.length === 2) {
    const existing = runtimeThreads.find((t) => t.kind === "dm" && t.memberHandles.length === 2 && members.every((m) => t.memberHandles.includes(m)));
    if (existing) return Response.json({ ok: true, id: existing.id });
  }
  const id = "t_" + Math.random().toString(36).slice(2, 8);
  runtimeThreads.unshift({ id, kind, title, memberHandles: members, capacity: 30, lines: [] });
  return Response.json({ ok: true, id });
}