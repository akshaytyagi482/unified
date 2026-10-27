/** Return only a same-origin relative destination; never allow open redirects. */
export function safeNextPath(value, fallback = "/") {
  const candidate = typeof value === "string" ? value.trim() : "";
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\") || /[\u0000-\u001f\u007f]/.test(candidate)) return fallback;
  try {
    const target = new URL(candidate, "https://youtoo.invalid");
    if (target.origin !== "https://youtoo.invalid" || target.pathname === "/login" || target.pathname.startsWith("/api/auth/")) return fallback;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
}
