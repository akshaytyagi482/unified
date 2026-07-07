import { CATEGORIES } from "@/lib/categories";
export async function GET() {
  return Response.json({ ok: true, categories: CATEGORIES });
}
