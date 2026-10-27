export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { safeNextPath } from "@/lib/safeRedirect";

const site = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function GET(req) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    const params = new URLSearchParams({ error: "google_not_configured" });
    const nextPath = safeNextPath(new URL(req.url).searchParams.get("next"));
    if (nextPath !== "/") params.set("next", nextPath);
    return Response.redirect(`${site()}/login?${params}`, 302);
  }
  // Random state stored in an httpOnly cookie -> verified on callback (CSRF).
  const state = crypto.randomBytes(16).toString("hex");
  const store = await cookies();
  store.set("youtoo_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  const nextPath = safeNextPath(new URL(req.url).searchParams.get("next"));
  store.set("youtoo_oauth_next", nextPath, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${site()}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });
  return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`, 302);
}
