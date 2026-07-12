export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { connectDB } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/lib/redis";
import { runtimeBounties } from "@/lib/runtimeStore";
import { isBanned } from "@/lib/blocks";

const STATUSES = ["open", "in-production", "fulfilled"];

export async function POST(_request, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Please sign in to vote." }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`vote:${session.handle}`, 60, 60);
  if (!rl.allowed) return Response.json({ ok: false, error: "Slow down a moment." }, { status: 429 });
  const conn = await connectDB();
  if (conn) {
    const Bounty = (await import("@/models/Bounty")).default;
    const bnt = await Bounty.findById(id).catch(() => null);
    if (!bnt) return Response.json({ ok: false, error: "not found" }, { status: 404 });
    const has = (bnt.voters || []).includes(session.handle);
    if (has) { bnt.voters = bnt.voters.filter((h) => h !== session.handle); bnt.votes = Math.max(0, (bnt.votes || 1) - 1); }
    else { bnt.voters = [...(bnt.voters || []), session.handle]; bnt.votes = (bnt.votes || 0) + 1; }
    await bnt.save();
    return Response.json({ ok: true, votes: bnt.votes, voted: !has });
  }
  const rb = runtimeBounties.find((x) => x._id === id);
  if (rb) {
    const has = (rb.voters || []).includes(session.handle);
    if (has) { rb.voters = rb.voters.filter((h) => h !== session.handle); rb.votes = Math.max(0, rb.votes - 1); }
    else { rb.voters = [...(rb.voters || []), session.handle]; rb.votes += 1; }
    return Response.json({ ok: true, votes: rb.votes, voted: !has });
  }
  return Response.json({ ok: true, dev: true });
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const Bounty = (await import("@/models/Bounty")).default;
    const bnt = await Bounty.findById(id).catch(() => null);
    if (!bnt) return Response.json({ ok: false, error: "not found" }, { status: 404 });
    if (bnt.submittedBy !== session.handle && bnt.creatorHandle !== session.handle) return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
    await Bounty.deleteOne({ _id: id });
    return Response.json({ ok: true });
  }
  const i = runtimeBounties.findIndex((x) => x._id === id);
  if (i >= 0 && (runtimeBounties[i].submittedBy === session.handle || runtimeBounties[i].creatorHandle === session.handle)) { runtimeBounties.splice(i, 1); return Response.json({ ok: true }); }
  return Response.json({ ok: false, error: "Not allowed." }, { status: 403 });
}

// PATCH { status } — only the creator the bounty is for can change status.
export async function PATCH(request, { params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const { status } = await request.json().catch(() => ({}));
  if (!STATUSES.includes(status)) return Response.json({ ok: false, error: "Bad status." }, { status: 400 });
  const conn = await connectDB();
  if (conn) {
    const Bounty = (await import("@/models/Bounty")).default;
    const bnt = await Bounty.findById(id).catch(() => null);
    if (!bnt) return Response.json({ ok: false, error: "not found" }, { status: 404 });
    if (bnt.creatorHandle !== session.handle) return Response.json({ ok: false, error: "Only the creator can change status." }, { status: 403 });
    bnt.status = status; await bnt.save();
    return Response.json({ ok: true, status });
  }
  const rb = runtimeBounties.find((x) => x._id === id);
  if (rb && rb.creatorHandle === session.handle) { rb.status = status; return Response.json({ ok: true, status }); }
  return Response.json({ ok: false, error: "Only the creator can change status." }, { status: 403 });
}
