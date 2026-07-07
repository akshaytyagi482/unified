export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { clearSession } from "@/lib/auth";
export async function POST() {
  await clearSession();
  return Response.json({ ok: true });
}
