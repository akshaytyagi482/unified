/**
 * Password hashing with Node's built-in scrypt (memory-hard KDF). No native
 * deps, no external service. Format: scrypt$<salt-hex>$<key-hex>. Verification
 * is constant-time to avoid leaking timing information.
 */
import crypto from "node:crypto";

const N = 16384, r = 8, p = 1, KEYLEN = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(String(password), salt, KEYLEN, { N, r, p }).toString("hex");
  return `scrypt$${salt}$${key}`;
}

export function verifyPassword(password, stored) {
  if (!stored || typeof stored !== "string" || !stored.startsWith("scrypt$")) return false;
  const [, salt, key] = stored.split("$");
  if (!salt || !key) return false;
  let derived;
  try { derived = crypto.scryptSync(String(password), salt, KEYLEN, { N, r, p }); }
  catch { return false; }
  const a = Buffer.from(key, "hex");
  return a.length === derived.length && crypto.timingSafeEqual(a, derived);
}
