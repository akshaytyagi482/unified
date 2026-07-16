export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { logger } from "@/lib/logger";
import { rateLimit } from "@/lib/redis";
import { sendFeedbackMail } from "@/lib/mail";
import { createPostHogClient } from "@/lib/posthog";

const KINDS = ["bug", "idea", "improvement", "other"];
const clip = (s, max) => String(s ?? "").slice(0, max).trim();
const validEmail = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function POST(req) {
  const session = await getSession();
  const rl = await rateLimit(`feedback:${session?.handle || "anon"}`, 5, 300); // 5 / 5 min
  const who = session?.handle ? "@" + session.handle : "anonymous";
  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  if (!rl.allowed) {
    const payload = { ok: false, error: "Please wait a bit before sending more feedback." };
    logger.warn("Feedback API rate limited", { requestId, who });
    logger.info("Feedback API response", { requestId, status: 429, body: payload });
    return Response.json(payload, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const message = clip(body.message, 4000);
  const email = clip(body.email, 200);
  const kind = KINDS.includes(body.kind) ? body.kind : "other";
  const path = clip(body.path, 300);
  logger.info("Feedback API request received", { requestId, who, kind, path, hasEmail: Boolean(email), messageLength: message.length });

  if (message.length < 3) {
    const payload = { ok: false, error: "Message is too short." };
    logger.info("Feedback API response", { requestId, status: 400, body: payload });
    return Response.json(payload, { status: 400 });
  }
  if (!validEmail(email)) {
    const payload = { ok: false, error: "That email doesn't look right." };
    logger.info("Feedback API response", { requestId, status: 400, body: payload });
    return Response.json(payload, { status: 400 });
  }

  const ua = clip(req.headers.get("user-agent"), 300);
  const doc = { kind, message, email: email || undefined, fromHandle: session?.handle, path, userAgent: ua };

  const conn = await connectDB();
  if (conn) {
    try {
      const Feedback = (await import("@/models/Feedback")).default;
      await Feedback.create(doc);
    } catch {}
  }

  const subject = `YouToo feedback [${kind}] — ${who}`;
  const text =
    `Kind: ${kind}\nFrom: ${who}${email ? " <" + email + ">" : ""}\n` +
    `Page: ${path || "-"}\nUser-Agent: ${ua || "-"}\n\n${message}`;

  let emailed = false;
  try {
    const r = await sendFeedbackMail({ subject, text, replyTo: email || undefined });
    emailed = !!r.sent;
  } catch {}

  const posthog = createPostHogClient();
  posthog.capture({
    distinctId: session?.handle || `anonymous-${requestId}`,
    event: "feedback_submitted",
    properties: { kind, authenticated: Boolean(session?.handle), emailed },
  });
  await posthog.shutdown();

  const payload = { ok: true, emailed };
  logger.info("Feedback API response", { requestId, status: 200, body: payload });
  return Response.json(payload);
}
