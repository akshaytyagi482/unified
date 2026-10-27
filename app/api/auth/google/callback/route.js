export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { cookies } from "next/headers";
import { setSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { createPostHogClient } from "@/lib/posthog";
import { runtimeUsers } from "@/lib/runtimeStore";
import { safeNextPath } from "@/lib/safeRedirect";

const site = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function GET(req) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const store = await cookies();
  const saved = store.get("youtoo_oauth_state")?.value;
  const nextPath = safeNextPath(store.get("youtoo_oauth_next")?.value);
  store.set("youtoo_oauth_state", "", { path: "/", maxAge: 0 }); // one-time use
  store.set("youtoo_oauth_next", "", { path: "/", maxAge: 0 });

  const loginUrl = (error) => {
    const params = new URLSearchParams({ error });
    if (nextPath !== "/") params.set("next", nextPath);
    return `${site()}/login?${params}`;
  };

  if (!code || !state || !saved || state !== saved) {
    return Response.redirect(loginUrl("oauth_state"), 302);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${site()}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const token = await tokenRes.json();
    if (!token.access_token) return Response.redirect(loginUrl("oauth_token"), 302);

    const uiRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    const profile = await uiRes.json();
    const email = profile.email;
    if (!email || profile.email_verified === false)
      return Response.redirect(loginUrl("oauth_email"), 302);

    let handle = String(email.split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20) || "user";
    const name = profile.name || handle;

    const conn = await connectDB();
    let needsOnboarding = false;
    if (conn) {
      const User = (await import("@/models/User")).default;
      let user = await User.findOne({ $or: [{ googleId: profile.sub }, { email }] }).lean();
      if (!user) {
        let h = handle, n = 1;
        while (await User.findOne({ handle: h }).select("_id").lean()) h = `${handle}${n++}`.slice(0, 20);
        handle = h;
        const created = await User.create({ handle, name, email, googleId: profile.sub, avatar: profile.picture });
        user = created.toObject();
      }
      needsOnboarding = !user.onboardingCompleted;
      await setSession({ handle: user.handle, name: user.name });
    } else {
      needsOnboarding = !runtimeUsers.some((entry) => entry.handle === handle && entry.onboardingCompleted);
      if (!runtimeUsers.some((entry) => entry.handle === handle)) runtimeUsers.push({ handle, name, email, avatar: profile.picture, interests: [], onboardingCompleted: false });
      await setSession({ handle, name });
    }
    const posthog = createPostHogClient();
    posthog.capture({
      distinctId: handle,
      event: "user_authenticated",
      properties: { authentication_method: "google" },
    });
    await posthog.shutdown();
    const destination = needsOnboarding
      ? `/onboarding${nextPath !== "/" ? `?next=${encodeURIComponent(nextPath)}` : ""}`
      : nextPath;
    return Response.redirect(`${site()}${destination}`, 302);
  } catch {
    return Response.redirect(loginUrl("oauth_failed"), 302);
  }
}
