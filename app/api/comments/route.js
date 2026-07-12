export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { createNotification } from "@/lib/notify";
import { commentsFor } from "@/lib/runtimeStore";
import { isBanned } from "@/lib/blocks";

/** Video comments — threaded one level, with toggleable likes. */

const shape = (c, viewer) => ({
  id: String(c._id || c.id),
  authorHandle: c.authorHandle || "",
  authorName: c.authorName || c.authorHandle || "Someone",
  authorAvatar: c.authorAvatar || "",
  body: c.body,
  parent: c.parent ? String(c.parent) : null,
  likeCount: (c.likedBy || []).length || c.likeCount || 0,
  likedByMe: Boolean(viewer && (c.likedBy || []).includes(viewer)),
  edited: Boolean(c.edited),
  at: c.createdAt || c.at || null,
});

async function videoOwner(slug) {
  const conn = await connectDB();
  if (!conn) return "";
  const Video = (await import("@/models/Video")).default;
  const v = await Video.findOne({ slug }).select("channelHandle").lean();
  return v?.channelHandle || "";
}

export async function GET(req) {
  const url = new URL(req.url);
  const slug = String(url.searchParams.get("slug") || "").slice(0, 120);
  if (!slug) return Response.json({ ok: false, error: "slug required" }, { status: 400 });
  const session = await getSession();
  const conn = await connectDB();
  if (conn) {
    const Comment = (await import("@/models/Comment")).default;
    const rows = await Comment.find({ videoSlug: slug }).sort({ createdAt: -1 }).limit(300).lean();
    return Response.json({ ok: true, comments: rows.map((c) => shape(c, session?.handle)) });
  }
  return Response.json({ ok: true, comments: commentsFor(slug).map((c) => shape(c, session?.handle)) });
}

export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`comment:${session.handle}`, 20, 60);
  if (!rl.allowed) return Response.json({ ok: false, error: "Slow down a moment." }, { status: 429 });

  const b = await req.json().catch(() => ({}));
  const slug = String(b.slug || "").slice(0, 120);
  const body = String(b.body || "").slice(0, 1000).trim();
  const parent = b.parent ? String(b.parent).slice(0, 64) : null;
  if (!slug || !body) return Response.json({ ok: false, error: "Write something first." }, { status: 400 });

  const me = await (async () => {
    const conn = await connectDB();
    if (!conn) return { name: session.name || session.handle, avatar: "" };
    const User = (await import("@/models/User")).default;
    const u = await User.findOne({ handle: session.handle }).select("name avatar").lean();
    return { name: u?.name || session.handle, avatar: u?.avatar || "" };
  })();

  let created;
  const conn = await connectDB();
  if (conn) {
    const Comment = (await import("@/models/Comment")).default;
    let parentDoc = null;
    if (parent) {
      parentDoc = await Comment.findById(parent).select("videoSlug authorHandle parent").lean().catch(() => null);
      // Replies stay one level deep: replying to a reply attaches to its top-level parent.
      if (!parentDoc || parentDoc.videoSlug !== slug) return Response.json({ ok: false, error: "Comment not found." }, { status: 404 });
    }
    const doc = await Comment.create({
      videoSlug: slug, authorHandle: session.handle, authorName: me.name, authorAvatar: me.avatar,
      body, parent: parentDoc ? (parentDoc.parent || parent) : null, likedBy: [],
    });
    created = shape(doc.toObject(), session.handle);
    if (parentDoc && parentDoc.authorHandle && parentDoc.authorHandle !== session.handle) {
      createNotification({ toHandle: parentDoc.authorHandle, kind: "reply", text: `@${session.handle} replied to your comment`, link: `/watch/${slug}` }).catch(() => {});
    }
  } else {
    const list = commentsFor(slug);
    let resolvedParent = null;
    if (parent) {
      const parentC = list.find((c) => c.id === parent);
      if (!parentC) return Response.json({ ok: false, error: "Comment not found." }, { status: 404 });
      resolvedParent = parentC.parent || parent;
      if (parentC.authorHandle !== session.handle) {
        createNotification({ toHandle: parentC.authorHandle, kind: "reply", text: `@${session.handle} replied to your comment`, link: `/watch/${slug}` }).catch(() => {});
      }
    }
    const c = { id: "c_" + Math.random().toString(36).slice(2, 10), videoSlug: slug, authorHandle: session.handle, authorName: me.name, authorAvatar: me.avatar, body, parent: resolvedParent, likedBy: [], at: Date.now() };
    list.unshift(c);
    created = shape(c, session.handle);
  }

  if (!parent) {
    const owner = await videoOwner(slug);
    if (owner && owner !== session.handle) {
      createNotification({ toHandle: owner, kind: "reply", text: `@${session.handle} commented on your video`, link: `/watch/${slug}` }).catch(() => {});
    }
  }
  return Response.json({ ok: true, comment: created });
}

// PATCH { id, action:"like" } toggles a like; { id, body } edits your own comment.
export async function PATCH(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || "");
  if (!id) return Response.json({ ok: false, error: "id required" }, { status: 400 });

  const conn = await connectDB();
  if (conn) {
    const Comment = (await import("@/models/Comment")).default;
    const doc = await Comment.findById(id).catch(() => null);
    if (!doc) return Response.json({ ok: false, error: "not found" }, { status: 404 });
    if (b.action === "like") {
      const has = (doc.likedBy || []).includes(session.handle);
      doc.likedBy = has ? doc.likedBy.filter((h) => h !== session.handle) : [...(doc.likedBy || []), session.handle];
      doc.likeCount = doc.likedBy.length;
      await doc.save();
      return Response.json({ ok: true, likeCount: doc.likeCount, likedByMe: !has });
    }
    const body = String(b.body || "").slice(0, 1000).trim();
    if (!body) return Response.json({ ok: false, error: "empty" }, { status: 400 });
    if (doc.authorHandle !== session.handle) return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
    doc.body = body; doc.edited = true;
    await doc.save();
    return Response.json({ ok: true, comment: shape(doc.toObject(), session.handle) });
  }

  for (const list of (await import("@/lib/runtimeStore")).runtimeComments.values()) {
    const c = list.find((x) => x.id === id);
    if (!c) continue;
    if (b.action === "like") {
      const has = c.likedBy.includes(session.handle);
      c.likedBy = has ? c.likedBy.filter((h) => h !== session.handle) : [...c.likedBy, session.handle];
      return Response.json({ ok: true, likeCount: c.likedBy.length, likedByMe: !has });
    }
    const body = String(b.body || "").slice(0, 1000).trim();
    if (!body) return Response.json({ ok: false, error: "empty" }, { status: 400 });
    if (c.authorHandle !== session.handle) return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
    c.body = body; c.edited = true;
    return Response.json({ ok: true, comment: shape(c, session.handle) });
  }
  return Response.json({ ok: false, error: "not found" }, { status: 404 });
}

// DELETE { id } — comment author or the video's owner.
export async function DELETE(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || "");
  if (!id) return Response.json({ ok: false, error: "id required" }, { status: 400 });

  const conn = await connectDB();
  if (conn) {
    const Comment = (await import("@/models/Comment")).default;
    const doc = await Comment.findById(id).lean().catch(() => null);
    if (!doc) return Response.json({ ok: false, error: "not found" }, { status: 404 });
    const owner = await videoOwner(doc.videoSlug);
    if (doc.authorHandle !== session.handle && owner !== session.handle) {
      return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
    }
    await Comment.deleteMany({ $or: [{ _id: id }, { parent: id }] });
    return Response.json({ ok: true });
  }

  for (const list of (await import("@/lib/runtimeStore")).runtimeComments.values()) {
    const c = list.find((x) => x.id === id);
    if (!c) continue;
    if (c.authorHandle !== session.handle) return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
    const drop = new Set([id, ...list.filter((x) => x.parent === id).map((x) => x.id)]);
    for (let i = list.length - 1; i >= 0; i--) if (drop.has(list[i].id)) list.splice(i, 1);
    return Response.json({ ok: true });
  }
  return Response.json({ ok: false, error: "not found" }, { status: 404 });
}
