export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getClubs } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { runtimeClubs, clubState } from "@/lib/runtimeStore";
import { isBanned } from "@/lib/blocks";
import { createPostHogClient } from "@/lib/posthog";

const slugify = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "club";
const IMG_OK = (u) => !u || /^https:\/\/[^\s"']+$/.test(u);

// GET /api/clubs?q=search
export async function GET(request) {
  const q = new URL(request.url).searchParams.get("q") || "";
  const clubs = await getClubs(q);
  return NextResponse.json({ count: clubs.length, clubs });
}

// POST /api/clubs  { name, description, accent?, banner? }  -> create a community
export async function POST(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Please sign in to create a community." }, { status: 401 });
  if (await isBanned(session.handle)) return Response.json({ ok: false, error: "This account has been suspended." }, { status: 403 });
  const rl = await rateLimit(`club:create:${session.handle}`, 5, 600);
  if (!rl.allowed) return NextResponse.json({ ok: false, error: "Too many clubs too fast — try later." }, { status: 429 });

  const b = await request.json().catch(() => ({}));
  const name = String(b.name || "").slice(0, 60).trim();
  const description = String(b.description || "").slice(0, 300).trim();
  const accent = /^#[0-9a-fA-F]{3,8}$/.test(b.accent) ? b.accent : "#06E7C4";
  const banner = IMG_OK(b.banner) && b.banner ? b.banner : "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1200&q=70";
  if (name.length < 3) return NextResponse.json({ ok: false, error: "Give your community a name (3+ characters)." }, { status: 400 });

  const slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    slug, name, description, accent, banner,
    creatorHandle: session.handle, memberCount: 1, members: [session.handle],
    threads: [], fanArt: [],
  };

  const conn = await connectDB();
  if (conn) {
    try {
      const Club = (await import("@/models/Club")).default;
      await Club.create(record);
    } catch {
      return NextResponse.json({ ok: false, error: "Could not create community." }, { status: 500 });
    }
  } else {
    runtimeClubs.unshift({ slug, name, description, accent, banner, creatorHandle: session.handle, memberCount: 0 });
    clubState(slug).members.add(session.handle);
  }
  const ph = createPostHogClient();
  ph.capture({ distinctId: session.handle, event: "club_created", properties: { clubId: slug, isPrivate: Boolean(b.private) } });
  await ph.shutdown();
  return NextResponse.json({ ok: true, slug });
}
