export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { connectDB } from "@/lib/mongodb";

export async function GET() {
  let db = false;
  try { db = !!(await connectDB()); } catch {}
  return Response.json({ ok: true, status: "healthy", db: db ? "connected" : "seed-mode", time: new Date().toISOString() });
}
