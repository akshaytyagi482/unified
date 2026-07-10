export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { getSession, setSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { logger } from "@/lib/logger";
import { runtimeUsers } from "@/lib/runtimeStore";

const HANDLE_RE = /^[a-z0-9_]{3,20}$/;

export async function GET() {
  const s = await getSession();
  return Response.json({ ok: true, user: s || null });
}

export async function PATCH(req) {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));

  const upd = {};
  if (typeof b.name === "string" && b.name.trim()) upd.name = b.name.slice(0, 60).trim();
  if (typeof b.bio === "string") upd.bio = b.bio.slice(0, 300);
  if (typeof b.avatar === "string") {
    const a = b.avatar.trim();
    // Accept an uploaded (data URL, small) image, a trusted https URL, or clearing it.
    if (a === "" || /^https:\/\//.test(a) || (a.startsWith("data:image/") && a.length <= 250000)) upd.avatar = a;
    else if (a.startsWith("data:image/")) return Response.json({ ok: false, error: "That image is too large — pick a smaller one." }, { status: 400 });
  }

  // Optional handle (username) change.
  let newHandle = null;
  if (typeof b.handle === "string") {
    const nh = b.handle.toLowerCase().trim();
    if (nh && nh !== s.handle) {
      if (!HANDLE_RE.test(nh)) return Response.json({ ok: false, error: "Handle must be 3–20 chars: a–z, 0–9, underscore." }, { status: 400 });
      newHandle = nh;
    }
  }

  const conn = await connectDB();
  if (conn) {
    const User = (await import("@/models/User")).default;
    if (newHandle) {
      const dup = await User.findOne({ handle: newHandle }).select("_id").lean();
      if (dup) return Response.json({ ok: false, error: "That handle is taken." }, { status: 409 });
    }
    const setDoc = { ...upd };
    if (newHandle) setDoc.handle = newHandle;
    await User.updateOne({ handle: s.handle }, { $set: setDoc });

    if (newHandle) {
      const old = s.handle, nh = newHandle;
      try {
        const [Video, Bounty, Club, Message, Notification] = await Promise.all([
          import("@/models/Video").then((m) => m.default),
          import("@/models/Bounty").then((m) => m.default),
          import("@/models/Club").then((m) => m.default),
          import("@/models/Message").then((m) => m.default),
          import("@/models/Notification").then((m) => m.default),
        ]);
        await Promise.all([
          Video.updateMany({ channelHandle: old }, { $set: { channelHandle: nh } }),
          Bounty.updateMany({ submittedBy: old }, { $set: { submittedBy: nh } }),
          Bounty.updateMany({ creatorHandle: old }, { $set: { creatorHandle: nh } }),
          Notification.updateMany({ toHandle: old }, { $set: { toHandle: nh } }),
          Club.updateMany({ creatorHandle: old }, { $set: { creatorHandle: nh } }),
          Club.updateMany({ members: old }, { $set: { "members.$[m]": nh } }, { arrayFilters: [{ m: old }] }),
          Club.updateMany({ "threads.authorHandle": old }, { $set: { "threads.$[t].authorHandle": nh } }, { arrayFilters: [{ "t.authorHandle": old }] }),
          Club.updateMany({ "fanArt.authorHandle": old }, { $set: { "fanArt.$[f].authorHandle": nh } }, { arrayFilters: [{ "f.authorHandle": old }] }),
          Message.updateMany({ memberHandles: old }, { $set: { "memberHandles.$[m]": nh } }, { arrayFilters: [{ m: old }] }),
          Message.updateMany({ hiddenFor: old }, { $set: { "hiddenFor.$[h]": nh } }, { arrayFilters: [{ h: old }] }),
          Message.updateMany({ "lines.authorName": old }, { $set: { "lines.$[l].authorName": nh } }, { arrayFilters: [{ "l.authorName": old }] }),
        ]);
      } catch (e) { logger.error("handle cascade failed", { msg: e?.message }); }
    }
  } else {
    let user = runtimeUsers.find((u) => u.handle === s.handle);
    if (!user) {
      user = { handle: s.handle, name: s.name || s.handle, avatar: "", bio: "", hoursWatched: 0 };
      runtimeUsers.push(user);
    }
    if (newHandle) user.handle = newHandle;
    Object.assign(user, upd);
  }

  const finalHandle = newHandle || s.handle;
  const finalName = upd.name || s.name;
  await setSession({ handle: finalHandle, name: finalName });
  return Response.json({ ok: true, user: { ...upd, handle: finalHandle }, handleChanged: !!newHandle, dev: !conn });
}
