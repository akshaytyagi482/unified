import { connectDB } from "./mongodb";
import { runtimeNotifications } from "./runtimeStore";
import { logger } from "./logger";

export async function createNotification({ toHandle, kind, text, link }) {
  if (!toHandle) return;
  const n = { toHandle, kind: kind || "system", text: String(text || "").slice(0, 200), link: link || "", read: false };
  try {
    const conn = await connectDB();
    if (conn) { const N = (await import("@/models/Notification")).default; await N.create(n); return; }
  } catch (e) { logger.error("createNotification failed", { msg: e?.message }); }
  runtimeNotifications.unshift({ id: "n_" + Math.random().toString(36).slice(2, 9), ...n, at: Date.now() });
}
