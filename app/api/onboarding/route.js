export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { clubState, runtimeClubs, runtimeUsers } from "@/lib/runtimeStore";

const ALLOWED = new Set(["anime", "kpop", "gaming", "movies", "sports", "music", "study"]);
const TERMS = {
  anime: ["anime", "manga"],
  kpop: ["k-pop", "kpop", "korean pop"],
  gaming: ["gaming", "games", "esports"],
  movies: ["movies", "films", "cinema"],
  sports: ["sports", "football", "cricket", "basketball"],
  music: ["music", "albums", "artists", "comeback"],
  study: ["study", "lofi", "focus"],
};

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    const user = await User.findOne({ handle: session.handle }).select("interests onboardingCompleted").lean();
    return Response.json({ ok: true, interests: user?.interests || [], completed: Boolean(user?.onboardingCompleted) });
  }
  const user = runtimeUsers.find((entry) => entry.handle === session.handle);
  return Response.json({ ok: true, interests: user?.interests || [], completed: Boolean(user?.onboardingCompleted) });
}

export async function POST(request) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const limit = await rateLimit(`onboarding:${session.handle}`, 5, 3600);
  if (!limit.allowed) return Response.json({ ok: false, error: "Please wait before changing your interests again." }, { status: 429 });
  const body = await request.json().catch(() => ({}));
  const interests = [...new Set((Array.isArray(body.interests) ? body.interests : []).filter((value) => ALLOWED.has(value)))].slice(0, 7);
  if (!interests.length) return Response.json({ ok: false, error: "Choose at least one interest to continue." }, { status: 400 });

  const conn = await connectDB();
  const joined = [];
  if (conn) {
    const User = (await import("@/models/User")).default;
    const Club = (await import("@/models/Club")).default;
    await User.updateOne({ handle: session.handle }, { $set: { interests, onboardingCompleted: true } });
    const clubs = await Club.find({}).select("slug name description members memberCount").limit(250).lean();
    const terms = interests.flatMap((interest) => TERMS[interest]);
    const matches = clubs.filter((club) => {
      const text = `${club.name || ""} ${club.description || ""}`.toLowerCase();
      return terms.some((term) => text.includes(term));
    }).slice(0, 3);
    for (const club of matches) {
      if ((club.members || []).includes(session.handle)) { joined.push(club.slug); continue; }
      await Club.updateOne({ _id: club._id, members: { $ne: session.handle } }, { $addToSet: { members: session.handle }, $inc: { memberCount: 1 } });
      joined.push(club.slug);
    }
  } else {
    const user = runtimeUsers.find((entry) => entry.handle === session.handle);
    if (user) { user.interests = interests; user.onboardingCompleted = true; }
    const terms = interests.flatMap((interest) => TERMS[interest]);
    for (const club of runtimeClubs) {
      const text = `${club.name || ""} ${club.description || ""}`.toLowerCase();
      if (terms.some((term) => text.includes(term))) {
        clubState(club.slug).members.add(session.handle);
        joined.push(club.slug);
      }
      if (joined.length >= 3) break;
    }
  }

  return Response.json({ ok: true, interests, joined });
}
