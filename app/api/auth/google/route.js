export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import crypto from "node:crypto";
import { cookies } from "next/headers";

const site = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return Response.redirect(`${site()}/login?error=google_not_configured`, 302);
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
