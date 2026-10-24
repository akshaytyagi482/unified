export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getClubBySlug } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { clubState, runtimeClubs } from "@/lib/runtimeStore";
import { createNotification } from "@/lib/notify";
import { isBanned } from "@/lib/blocks";
import { newClubSubdocumentId } from "@/lib/clubIds";

const IMG_OK = (u) => /^https:\/\/[^\s"']+$/.test(u);
const idEq = (a, b) => String(a) === String(b);

export async function GET(_req, { params }) {
  const { slug } = await params;
  const club = await getClubBySlug(slug);
  if (!club) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ club });
}

export async function DELETE(_req, { params }) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const Club = (await import("@/models/Club")).default;
    const c = await Club.findOne({ slug });
    if (!c) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
    if (c.creatorHandle !== session.handle) return NextResponse.json({ ok: false, error: "Only the owner can delete this club." }, { status: 403 });
    await Club.deleteOne({ slug });
    return NextResponse.json({ ok: true });
  }
  const i = runtimeClubs.findIndex((c) => c.slug === slug);
  if (i >= 0 && runtimeClubs[i].creatorHandle === session.handle) { runtimeClubs.splice(i, 1); return NextResponse.json({ ok: true }); }
  return NextResponse.json({ ok: false, error: "Only the owner can delete this club." }, { status: 403 });
}

export async function POST(request, { params }) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Please sign in first." }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`club:act:${session.handle}`, 80, 60);
  if (!rl.allowed) return NextResponse.json({ ok: false, error: "Slow down a moment." }, { status: 429 });

  const b = await request.json().catch(() => ({}));
  const action = b.action;
  const handle = session.handle;
  const conn = await connectDB();
  const Club = conn ? (await import("@/models/Club")).default : null;

  // Run fn against the club (Mongoose doc in DB mode, clubState overlay in dev).
  async function withClub(fn) {
    if (conn) {
      const c = await Club.findOne({ slug });
      if (!c) return NextResponse.json({ ok: false, error: "No such club." }, { status: 404 });
      const r = await fn(c);
      c.markModified("threads"); c.markModified("fanArt");
      await c.save();
      return r;
    }
    return fn(clubState(slug));
  }

  if (action === "join") {
    if (conn) {
      const c = await Club.findOne({ slug });
      if (!c) return NextResponse.json({ ok: false, error: "No such club." }, { status: 404 });
      const j = c.members?.includes(handle);
      if (j) { c.members = c.members.filter((h) => h !== handle); c.memberCount = Math.max(0, (c.memberCount || 1) - 1); }
      else { c.members = [...(c.members || []), handle]; c.memberCount = (c.memberCount || 0) + 1; }
      await c.save();
      return NextResponse.json({ ok: true, joined: !j, memberCount: c.memberCount });
    }
    const st = clubState(slug); const j = st.members.has(handle); j ? st.members.delete(handle) : st.members.add(handle);
    return NextResponse.json({ ok: true, joined: !j });
  }

  if (action === "thread") {
    const title = String(b.title || "").slice(0, 180).trim();
    const body = String(b.body || "").slice(0, 10000).trim();
    const kind = ["text", "link", "image"].includes(b.kind) ? b.kind : "text";
    const url = String(b.url || "").trim();
    const imageUrl = String(b.imageUrl || "").trim();
    if (!title) return NextResponse.json({ ok: false, error: "Add a title first." }, { status: 400 });
    if (kind === "link" && !/^https:\/\//i.test(url)) return NextResponse.json({ ok: false, error: "Add a valid HTTPS link." }, { status: 400 });
    if (kind === "image" && !IMG_OK(imageUrl)) return NextResponse.json({ ok: false, error: "Add a valid HTTPS image URL." }, { status: 400 });
    const thread = { _id: newClubSubdocumentId(conn, "th_"), author: session.name || handle, authorHandle: handle, authorAvatar: "", title, body, kind, url: kind === "link" ? url : "", imageUrl: kind === "image" ? imageUrl : "", likes: 0, score: 0, likedBy: [], upvotedBy: [], downvotedBy: [], replies: [], createdAt: new Date() };
    if (conn) await Club.updateOne({ slug }, { $push: { threads: { $each: [thread], $position: 0 } } });
    else clubState(slug).threads.unshift(thread);
    return NextResponse.json({ ok: true, thread });
  }

  if (action === "editthread") {
    const nb = String(b.body || "").slice(0, 1000).trim();
    if (!nb) return NextResponse.json({ ok: false, error: "Empty." }, { status: 400 });
    return withClub((c) => {
      const th = (c.threads || []).find((x) => idEq(x._id, b.id));
      if (!th) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
      if (th.authorHandle !== handle && c.creatorHandle !== handle) return NextResponse.json({ ok: false, error: "Not allowed." }, { status: 403 });
      th.body = nb; return NextResponse.json({ ok: true });
    });
  }

  if (action === "delthread") {
    return withClub((c) => {
      const th = (c.threads || []).find((x) => idEq(x._id, b.id));
      if (!th) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
      if (th.authorHandle !== handle && c.creatorHandle !== handle) return NextResponse.json({ ok: false, error: "Not allowed." }, { status: 403 });
      c.threads = c.threads.filter((x) => !idEq(x._id, b.id));
      return NextResponse.json({ ok: true });
    });
  }

  if (action === "likethread") {
    return withClub((c) => {
      const th = (c.threads || []).find((x) => idEq(x._id, b.id));
      if (!th) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
      const has = (th.likedBy || []).includes(handle);
      if (has) { th.likedBy = th.likedBy.filter((h) => h !== handle); th.likes = Math.max(0, (th.likes || 1) - 1); }
      else { th.likedBy = [...(th.likedBy || []), handle]; th.likes = (th.likes || 0) + 1; }
      return NextResponse.json({ ok: true, likes: th.likes, liked: !has });
    });
  }

  if (action === "votethread") {
    const value = Number(b.value);
    if (![1, -1, 0].includes(value)) return NextResponse.json({ ok: false, error: "Invalid vote." }, { status: 400 });
    return withClub((c) => {
      const th = (c.threads || []).find((x) => idEq(x._id, b.id));
      if (!th) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
      th.upvotedBy = th.upvotedBy || [];
      th.downvotedBy = th.downvotedBy || [];
      const hadUp = th.upvotedBy.includes(handle);
      const hadDown = th.downvotedBy.includes(handle);
      const next = value === 1 && hadUp ? 0 : value === -1 && hadDown ? 0 : value;
      const previousVote = hadUp ? 1 : hadDown ? -1 : 0;
      th.upvotedBy = th.upvotedBy.filter((h) => h !== handle);
      th.downvotedBy = th.downvotedBy.filter((h) => h !== handle);
      if (next === 1) th.upvotedBy.push(handle);
      if (next === -1) th.downvotedBy.push(handle);
      th.score = (Number.isFinite(th.score) ? th.score : (th.likes || 0)) + next - previousVote;
      return NextResponse.json({ ok: true, score: th.score, vote: next });
    });
  }

  if (action === "reply") {
    const rb = String(b.body || "").slice(0, 500).trim();
    if (!rb) return NextResponse.json({ ok: false, error: "Empty." }, { status: 400 });
    const reply = { _id: newClubSubdocumentId(conn, "re_"), author: session.name || handle, authorHandle: handle, body: rb, parentId: String(b.parentId || "").slice(0, 64), at: new Date() };
    return withClub((c) => {
      const th = (c.threads || []).find((x) => idEq(x._id, b.id));
      if (!th) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
      if (reply.parentId && !(th.replies || []).some((x) => idEq(x._id, reply.parentId))) return NextResponse.json({ ok: false, error: "Parent comment not found." }, { status: 404 });
      if (th.authorHandle && th.authorHandle !== handle) createNotification({ toHandle: th.authorHandle, kind: "reply", text: `@${handle} replied to your post`, link: `/communities/${slug}` }).catch(() => {});
      th.replies = [...(th.replies || []), reply];
      return NextResponse.json({ ok: true, reply });
    });
  }

  if (action === "fanart") {
    const image = String(b.image || "").trim();
    const caption = String(b.caption || "").slice(0, 140).trim();
    if (!IMG_OK(image)) return NextResponse.json({ ok: false, error: "Paste a valid https image link." }, { status: 400 });
    const art = { _id: newClubSubdocumentId(conn, "fa_"), author: session.name || handle, authorHandle: handle, image, caption, likes: 0, likedBy: [] };
    if (conn) await Club.updateOne({ slug }, { $push: { fanArt: { $each: [art], $position: 0 } } });
    else clubState(slug).fanArt.unshift(art);
    return NextResponse.json({ ok: true, art });
  }

  if (action === "likeart") {
    return withClub((c) => {
      const a = (c.fanArt || []).find((x) => idEq(x._id, b.id));
      if (!a) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
      const has = (a.likedBy || []).includes(handle);
      if (has) { a.likedBy = a.likedBy.filter((h) => h !== handle); a.likes = Math.max(0, (a.likes || 1) - 1); }
      else { a.likedBy = [...(a.likedBy || []), handle]; a.likes = (a.likes || 0) + 1; }
      return NextResponse.json({ ok: true, likes: a.likes, liked: !has });
    });
  }

  if (action === "delart") {
    return withClub((c) => {
      const a = (c.fanArt || []).find((x) => idEq(x._id, b.id));
      if (!a) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
      if (a.authorHandle !== handle && c.creatorHandle !== handle) return NextResponse.json({ ok: false, error: "Not allowed." }, { status: 403 });
      c.fanArt = c.fanArt.filter((x) => !idEq(x._id, b.id));
      return NextResponse.json({ ok: true });
    });
  }

  return NextResponse.json({ ok: false, error: "Unknown action." }, { status: 400 });
}
