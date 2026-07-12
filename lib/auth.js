/**
 * Sessions — httpOnly-cookie JWTs (HS256 via `jose`).
 *
 * Real, build-safe, zero external service. Structured to be swapped for
 * NextAuth/Auth.js later (same session shape). A dev AUTH_SECRET default keeps
 * `next build`/`next dev` working; set AUTH_SECRET in production.
 */
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const DEV_SECRET = "youtoo-dev-secret-change-me";
const RAW_SECRET = process.env.AUTH_SECRET;
// Refuse to run in production with a missing/default secret (forgeable sessions).
// Skipped during `next build` (NEXT_PHASE === "phase-production-build") so the
// build still works without secrets set.
if (
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== "phase-production-build" &&
  (!RAW_SECRET || RAW_SECRET === DEV_SECRET)
) {
  throw new Error(
    "AUTH_SECRET must be set to a strong, unique value in production. Refusing to start with the default."
  );
}
const SECRET = new TextEncoder().encode(RAW_SECRET || DEV_SECRET);
const COOKIE = "youtoo_session";

export async function signSession(payload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);
}

/**
 * Short-lived token the browser hands to the Socket.IO server so realtime
 * identity is verified, not client-claimed. Signed with the same secret the
 * socket server checks against.
 */
export async function signSocketToken(payload) {
  return await new SignJWT({ handle: payload.handle, name: payload.name || payload.handle })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(SECRET);
}

export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload;
  } catch {
    return null;
  }
}

/** Read the current session from the request cookie (server components / routes). */
export async function getSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  return verifySession(token);
}

/** Set/clear the session cookie (call inside a route handler or server action). */
export async function setSession(payload) {
  const token = await signSession(payload);
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return token;
}
export async function clearSession() {
  const store = await cookies();
  store.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}
export const SESSION_COOKIE = COOKIE;
