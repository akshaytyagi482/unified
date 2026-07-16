export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import crypto from "crypto";
import { setSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { hashPassword } from "@/lib/password";
import { sendMail } from "@/lib/mail";
import { logger } from "@/lib/logger";
import { createNotification } from "@/lib/notify";
import { runtimeFriendships, runtimeUsers } from "@/lib/runtimeStore";
import { createPostHogClient } from "@/lib/posthog";

// Invite-a-friend: a signup arriving via /login?invite=<handle> starts out
// already friends with the inviter (both get notified).
async function connectInviter(User, inviterHandle, newHandle) {
  try {
    const inviter = await User.findOne({ handle: inviterHandle }).select("_id handle").lean();
    if (!inviter) return;
    const fresh = await User.findOne({ handle: newHandle }).select("_id").lean();
    if (!fresh) return;
    const Friendship = (await import("@/models/Friendship")).default;
    await Friendship.updateOne(
      { requester: inviter._id, addressee: fresh._id },
      { $setOnInsert: { status: "accepted" } },
      { upsert: true }
    );
    createNotification({ toHandle: inviterHandle, kind: "friend", text: `@${newHandle} joined YouToo from your invite — you're now friends`, link: `/u/${newHandle}` }).catch(() => {});
    createNotification({ toHandle: newHandle, kind: "friend", text: `You and @${inviterHandle} are now friends`, link: `/u/${inviterHandle}` }).catch(() => {});
  } catch (e) {
    logger.error("invite connect failed", { msg: e?.message });
  }
}

const HANDLE_RE = /^[a-z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const handle = String(b.handle || "").toLowerCase().trim();
  const name = String(b.name || "").slice(0, 60).trim() || handle;
  const password = String(b.password || "");
  const email = String(b.email || "").toLowerCase().trim();
  const invite = String(b.invite || "").toLowerCase().replace(/^@/, "").trim().slice(0, 20);

  const rl = await rateLimit(`register:${handle || "anon"}`, 5, 600);
  if (!rl.allowed) return Response.json({ ok: false, error: "Too many sign-up attempts. Try later." }, { status: 429 });
  if (!HANDLE_RE.test(handle)) return Response.json({ ok: false, error: "Handle must be 3–20 chars: a–z, 0–9, underscore." }, { status: 400 });
  if (password.length < 8) return Response.json({ ok: false, error: "Use a password of at least 8 characters." }, { status: 400 });
  if (email && !EMAIL_RE.test(email)) return Response.json({ ok: false, error: "That email doesn't look right." }, { status: 400 });

  const conn = await connectDB();
  if (!conn) {
    if (process.env.NODE_ENV === "production") return Response.json({ ok: false, error: "Sign-up unavailable (no database configured)." }, { status: 503 });
    if (!runtimeUsers.some((u) => u.handle === handle)) runtimeUsers.push({ handle, name, avatar: "", bio: "", hoursWatched: 0 });
    if (invite && invite !== handle && runtimeUsers.some((u) => u.handle === invite)) {
      runtimeFriendships.push({ requester: invite, recipient: handle, status: "accepted", createdAt: Date.now() });
    }
    await setSession({ handle, name });
    const posthog = createPostHogClient();
    posthog.capture({ distinctId: handle, event: "user_registered", properties: { authentication_method: "handle_password", invited: Boolean(invite) } });
    await posthog.shutdown();
    return Response.json({ ok: true, user: { handle, name }, dev: true });
  }

  const User = (await import("@/models/User")).default;
  const exists = await User.findOne({ handle }).select("_id").lean();
  if (exists) return Response.json({ ok: false, error: "That handle is taken." }, { status: 409 });
  if (email) { const taken = await User.findOne({ email }).select("_id").lean(); if (taken) return Response.json({ ok: false, error: "That email is already in use." }, { status: 409 }); }

  const doc = { handle, name, passwordHash: hashPassword(password) };
  if (email) { doc.email = email; doc.emailVerified = false; doc.verifyToken = crypto.randomBytes(24).toString("hex"); doc.verifyTokenExp = new Date(Date.now() + 24 * 3600 * 1000); }
  try { await User.create(doc); }
  catch (e) { logger.error("register create failed", { msg: e?.message }); return Response.json({ ok: false, error: "Could not create the account." }, { status: 500 }); }

  if (email) {
    try { await sendMail({ to: email, subject: "Verify your YouToo email", text: `Welcome to YouToo, @${handle}!\n\nConfirm your email:\n${SITE}/verify?token=${doc.verifyToken}\n\nThis link expires in 24 hours.` }); }
    catch (e) { logger.error("verify email send failed", { msg: e?.message }); }
  }
  if (invite && invite !== handle) await connectInviter(User, invite, handle);
  await setSession({ handle, name });
  const posthog = createPostHogClient();
  posthog.capture({ distinctId: handle, event: "user_registered", properties: { authentication_method: "handle_password", invited: Boolean(invite) } });
  await posthog.shutdown();
  return Response.json({ ok: true, user: { handle, name }, emailPending: !!email });
}
