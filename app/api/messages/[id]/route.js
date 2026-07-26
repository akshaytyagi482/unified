export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { isBlockedBetween, isBanned } from "@/lib/blocks";
import { createNotification } from "@/lib/notify";
import { runtimeNotifications, runtimeThreads } from "@/lib/runtimeStore";
import { parseYouTubeId } from "@/lib/youtube";

// One unread "new message" notification per conversation — a busy thread
// shouldn't bury the bell.
async function notifyRecipients(threadId, doc, fromHandle) {
  const link = "/messages?c=" + threadId;
  const recipients = (doc.memberHandles || []).filter((h) => h && h !== fromHandle);
  const conn = await connectDB();
  for (const toHandle of recipients) {
    try {
      if (conn) {
        const Notification = (await import("@/models/Notification")).default;
        const existing = await Notification.findOne({ toHandle, link, read: false }).select("_id").lean();
        if (existing) continue;
      } else if (runtimeNotifications.some((n) => n.toHandle === toHandle && n.link === link && !n.read)) continue;
      await createNotification({ toHandle, kind: "reply", text: `@${fromHandle} sent you a message`, link });
    } catch {}
  }
}

function getLineId(line) {
  if (!line) return "";
  if (typeof line.get === "function") {
    const stored = line.get("id", null, { getters: false });
    if (stored) return String(stored);
  }
  return String(line.id || line._id || "");
}

function lineFor(line, viewerHandle) {
  return {
    id: getLineId(line), authorName: line.authorName, body: line.body, kind: line.kind,
    videoId: line.videoId, sticker: line.sticker, mediaUrl: line.mediaUrl,
    replyTo: line.replyTo || null, reactions: (line.reactions || []).map((r) => ({ emoji: r.emoji, handles: r.handles || [] })),
    pinned: Boolean(line.pinned), edited: Boolean(line.edited), at: line.at,
    readBy: (line.readBy || []).filter((r) => r.handle !== viewerHandle).map((r) => r.handle),
  };
}

async function loadThread(id, session) {
  const conn = await connectDB();
  if (conn) {
    const T = (await import("@/models/Message")).default;
    const t = await T.findById(id).catch(() => null);
    if (!t || !(t.memberHandles || []).includes(session.handle)) return { err: 404 };
    return { conn: true, T, doc: t };
  }
  const t = runtimeThreads.find((x) => x.id === id);
  if (!t) return { err: 404 };
  return { conn: false, doc: t };
}

function titleFor(t, viewerHandle) {
  if (t.kind !== "dm") return t.title;
  return (t.memberHandles || []).find((handle) => handle !== viewerHandle) || t.title || "Direct message";
}

export async function GET(request, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const r = await loadThread(id, session);
  if (r.err) return Response.json({ ok: false, error: "not found" }, { status: 404 });
  const t = r.doc;
  const q = new URL(request.url).searchParams.get("q")?.trim().toLowerCase();
  const lines = (t.lines || []).filter((l) => !(l.deletedFor || []).includes(session.handle)).map((l) => lineFor(l, session.handle));
  const filtered = q ? lines.filter((l) => `${l.body || ""} ${l.authorName || ""}`.toLowerCase().includes(q)) : lines;
  return Response.json({ ok: true, thread: { id: t.id || String(t._id), kind: t.kind, title: titleFor(t, session.handle), memberHandles: t.memberHandles || [], members: (t.memberHandles || []).length, capacity: t.capacity, lines: filtered, pinned: lines.filter((l) => l.pinned) } });
}

export async function POST(request, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`msg:${session.handle}`, 60, 60);
  if (!rl.allowed) return Response.json({ ok: false, error: "Slow down a moment." }, { status: 429 });
  const b = await request.json().catch(() => ({}));

  const r = await loadThread(id, session);
  if (r.err) return Response.json({ ok: false, error: "not found" }, { status: 404 });

  if (b.action === "react" || b.action === "pin" || b.action === "read") {
    const line = (r.doc.lines || []).find((l) => getLineId(l) === String(b.lineId));
    if (!line) return Response.json({ ok: false, error: "message not found" }, { status: 404 });
    if (b.action === "react") {
      const emoji = String(b.emoji || "").slice(0, 12);
      if (!emoji) return Response.json({ ok: false, error: "emoji required" }, { status: 400 });
      const reactions = line.reactions || [];
      const reaction = reactions.find((item) => item.emoji === emoji);
      if (reaction) reaction.handles = (reaction.handles || []).includes(session.handle) ? reaction.handles.filter((h) => h !== session.handle) : [...reaction.handles, session.handle];
      else reactions.push({ emoji, handles: [session.handle] });
      line.reactions = reactions.filter((item) => item.handles?.length);
    } else if (b.action === "pin") {
      if (line.authorName !== session.handle && r.doc.kind !== "group") return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
      line.pinned = !line.pinned;
    } else {
      const readBy = line.readBy || [];
      if (!readBy.some((item) => item.handle === session.handle)) readBy.push({ handle: session.handle, at: new Date() });
      line.readBy = readBy;
    }
    if (r.conn) { r.doc.markModified("lines"); await r.doc.save(); }
    return Response.json({ ok: true, line: lineFor(line, session.handle), memberHandles: r.doc.memberHandles || [] });
  }

  // Invite a member to a group (must already be a member; respects capacity).
  if (b.action === "invite") {
    const target = String(b.handle || "").toLowerCase().replace(/^@/, "").trim();
    if (!target) return Response.json({ ok: false, error: "Enter a handle." }, { status: 400 });
    const ri = r;
    if (ri.doc.kind !== "group") return Response.json({ ok: false, error: "Only groups can invite members." }, { status: 400 });
    if (await isBlockedBetween(session.handle, target)) return Response.json({ ok: false, error: "You can't invite this user." }, { status: 403 });
    const cap = ri.doc.capacity || 30;
    if ((ri.doc.memberHandles || []).includes(target)) return Response.json({ ok: false, error: "Already a member." }, { status: 400 });
    if ((ri.doc.memberHandles || []).length >= cap) return Response.json({ ok: false, error: `This group is full (${cap}).` }, { status: 400 });
    ri.doc.memberHandles = [...(ri.doc.memberHandles || []), target];
    if (ri.conn) await ri.doc.save();
    return Response.json({ ok: true, members: ri.doc.memberHandles.length });
  }

  const lineId = "l_" + Math.random().toString(36).slice(2, 10);
  let line;
  const reply = b.replyTo && typeof b.replyTo === "object" ? { id: String(b.replyTo.id || "").slice(0, 80), authorName: String(b.replyTo.authorName || "").slice(0, 40), body: String(b.replyTo.body || "").slice(0, 160) } : null;
  if (b.mediaUrl && /^https:\/\//i.test(String(b.mediaUrl))) {
    line = { id: lineId, authorName: session.handle, kind: "media", mediaUrl: String(b.mediaUrl).slice(0, 800), body: String(b.body || "").slice(0, 500), replyTo: reply, at: Date.now() };
  } else if (b.sticker) {
    line = { id: lineId, authorName: session.handle, kind: "sticker", sticker: String(b.sticker).slice(0, 8), body: "", replyTo: reply, at: Date.now() };
  } else {
    const body = String(b.body || "").slice(0, 2000).trim();
    if (!body) return Response.json({ ok: false, error: "empty" }, { status: 400 });
    let videoId = null;
    for (const tok of body.split(/\s+/)) { const v = parseYouTubeId(tok); if (v) { videoId = v; break; } }
    line = videoId ? { id: lineId, authorName: session.handle, kind: "video", videoId, body, replyTo: reply, at: Date.now() } : { id: lineId, authorName: session.handle, kind: "text", body, replyTo: reply, at: Date.now() };
  }
  if (r.doc.kind === "dm") {
    const other = (r.doc.memberHandles || []).find((h) => h !== session.handle);
    if (other && (await isBlockedBetween(session.handle, other))) {
      return Response.json({ ok: false, error: "You can't message this user." }, { status: 403 });
    }
  }
  if (r.conn) {
    r.doc.lines.push({ id: lineId, authorName: line.authorName, body: line.body, kind: line.kind, videoId: line.videoId, sticker: line.sticker, mediaUrl: line.mediaUrl, replyTo: line.replyTo, at: new Date() });
    // Sending to a deleted DM makes it visible again for its participants.
    if (r.doc.kind === "dm") r.doc.hiddenFor = [];
    await r.doc.save();
  } else {
    r.doc.lines.push(line);
    if (r.doc.kind === "dm") r.doc.hiddenFor = [];
  }
  notifyRecipients(id, r.doc, session.handle).catch(() => {});
  return Response.json({ ok: true, line, memberHandles: r.doc.memberHandles || [] });
}

// PATCH { lineId, body } — edit your own text message.
export async function PATCH(request, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const { lineId: requestedLineId, body } = await request.json().catch(() => ({}));
  const nb = String(body || "").slice(0, 2000).trim();
  if (!nb) return Response.json({ ok: false, error: "empty" }, { status: 400 });
  const r = await loadThread(id, session);
  if (r.err) return Response.json({ ok: false, error: "not found" }, { status: 404 });
  const line = (r.doc.lines || []).find((l) => getLineId(l) === String(requestedLineId));
  if (!line) return Response.json({ ok: false, error: "not found" }, { status: 404 });
  if (line.authorName !== session.handle) return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
  if (Date.now() - new Date(line.at).getTime() > 15 * 60 * 1000) return Response.json({ ok: false, error: "Messages can only be edited within 15 minutes." }, { status: 400 });
  if (line.kind !== "text") return Response.json({ ok: false, error: "Only text messages can be edited." }, { status: 400 });
  line.body = nb; line.edited = true;
  if (r.conn) { r.doc.markModified("lines"); await r.doc.save(); }
  return Response.json({ ok: true });
}

// DELETE { lineId } deletes a message; no lineId leaves the conversation.
export async function DELETE(request, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const b = await request.json().catch(() => ({}));
  const r = await loadThread(id, session);
  if (r.err) return Response.json({ ok: false, error: "not found" }, { status: 404 });

  if (b.lineId) {
    const line = (r.doc.lines || []).find((l) => getLineId(l) === String(b.lineId));
    if (!line) return Response.json({ ok: false, error: "not found" }, { status: 404 });
    if (b.scope === "me") {
      line.deletedFor = [...new Set([...(line.deletedFor || []), session.handle])];
    } else {
      if (line.authorName !== session.handle) return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
      r.doc.lines = (r.doc.lines || []).filter((l) => getLineId(l) !== String(b.lineId));
    }
    if (r.conn) { r.doc.markModified("lines"); await r.doc.save(); }
    return Response.json({ ok: true, deleted: b.lineId });
  }

  // Deleting a DM is per-viewer and must never remove a participant. A later
  // message clears hiddenFor, which brings it back to the inbox.
  if (r.doc.kind === "dm") {
    if (!(r.doc.hiddenFor || []).includes(session.handle)) r.doc.hiddenFor = [...(r.doc.hiddenFor || []), session.handle];
    if (r.conn) await r.doc.save();
    return Response.json({ ok: true, deleted: true });
  }

  // Groups retain normal leave behavior.
  r.doc.memberHandles = (r.doc.memberHandles || []).filter((h) => h !== session.handle);
  if (r.conn) {
    if (r.doc.memberHandles.length === 0) await r.T.deleteOne({ _id: r.doc._id });
    else await r.doc.save();
  } else {
    if (r.doc.memberHandles.length === 0) { const i = runtimeThreads.findIndex((x) => x.id === id); if (i >= 0) runtimeThreads.splice(i, 1); }
  }
  return Response.json({ ok: true, left: true });
}
