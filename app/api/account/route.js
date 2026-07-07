export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { getSession, clearSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { logger } from "@/lib/logger";

export async function DELETE() {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Please sign in." }, { status: 401 });
  const h = session.handle;
  const conn = await connectDB();
  if (conn) {
    try {
      const User = (await import("@/models/User")).default;
      const Video = (await import("@/models/Video")).default;
      const Bounty = (await import("@/models/Bounty")).default;
      const Club = (await import("@/models/Club")).default;
      await Promise.all([
        User.deleteOne({ handle: h }),
        Video.deleteMany({ channelHandle: h }),
        Bounty.deleteMany({ submittedBy: h }),
        // remove their content + membership from clubs
        Club.updateMany({}, { $pull: { members: h, threads: { authorHandle: h }, fanArt: { authorHandle: h } } }),
      ]);
    } catch (e) { logger.error("account delete failed", { msg: e?.message }); return Response.json({ ok: false, error: "Could not delete the account." }, { status: 500 }); }
  }
  await clearSession();
  return Response.json({ ok: true });
}
