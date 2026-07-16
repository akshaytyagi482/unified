export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/redis";
import { runtimeReports } from "@/lib/runtimeStore";
import { sendFeedbackMail } from "@/lib/mail";
import { createPostHogClient } from "@/lib/posthog";

const TYPES = ["message", "thread", "fanart", "video", "user", "bounty", "comment"];

export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Please sign in to report." }, { status: 401 });
  const rl = await rateLimit(`report:${session.handle}`, 20, 300);
  if (!rl.allowed) return Response.json({ ok: false, error: "Too many reports. Try later." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const targetType = TYPES.includes(b.targetType) ? b.targetType : null;
  if (!targetType) return Response.json({ ok: false, error: "Bad report." }, { status: 400 });
  const doc = { targetType, targetId: String(b.targetId || "").slice(0, 200), context: String(b.context || "").slice(0, 200), reason: String(b.reason || "").slice(0, 500), byHandle: session.handle, resolved: false };

  const conn = await connectDB();
  if (conn) { try { const Report = (await import("@/models/Report")).default; await Report.create(doc); } catch {} }
  else runtimeReports.push({ ...doc, at: Date.now() });

  try { await sendFeedbackMail({ subject: `YouToo report [${targetType}] from @${session.handle}`, text: `Target: ${targetType} ${doc.targetId}\nContext: ${doc.context}\nReason: ${doc.reason}` }); } catch {}

  const ph = createPostHogClient();
  ph.capture({ distinctId: session.handle, event: "report_submitted", properties: { reason: doc.reason, targetType } });
  await ph.shutdown();

  return Response.json({ ok: true });
}
