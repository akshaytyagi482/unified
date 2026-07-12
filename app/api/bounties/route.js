export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getBounties } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/lib/redis";
import { runtimeBounties } from "@/lib/runtimeStore";
import { isBanned } from "@/lib/blocks";

const ser = (d) => JSON.parse(JSON.stringify(d));

// GET /api/bounties  -> list (votes desc)
export async function GET() {
  const bounties = await getBounties();
  return NextResponse.json({ count: bounties.length, bounties });
}

// POST /api/bounties  -> create (auth); persists to DB or dev store
export async function POST(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Please sign in to post a bounty." }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`bounty:${session.handle}`, 10, 300);
  if (!rl.allowed) return NextResponse.json({ ok: false, error: "Slow down a moment." }, { status: 429 });

  const body = await request.json().catch(() => ({}));
  const title = String(body.title || "").slice(0, 140).trim();
  if (title.length < 3) return NextResponse.json({ ok: false, error: "Give your idea a title (3+ chars)." }, { status: 400 });
  const detail = String(body.detail || "").slice(0, 500).trim();
  const creatorHandle = String(body.creatorHandle || session.handle).slice(0, 40);

  const conn = await connectDB();
  if (conn) {
    const Bounty = (await import("@/models/Bounty")).default;
    const created = await Bounty.create({ title, detail, creatorHandle, submittedBy: session.handle, votes: 1, voters: [session.handle], status: "open" });
    return NextResponse.json({ ok: true, bounty: ser(created) });
  }
  const bounty = { _id: "b_" + Math.random().toString(36).slice(2, 8), title, detail, creatorHandle, submittedBy: session.handle, votes: 1, voters: [session.handle], status: "open" };
  runtimeBounties.unshift(bounty);
  return NextResponse.json({ ok: true, bounty });
}
