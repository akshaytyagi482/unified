/**
 * Minimal structured logger. Replaces silent `catch {}` swallows so failures
 * are visible in production logs. If you later add @sentry/nextjs, forward
 * `error()` to Sentry.captureException here — the call sites won't change.
 */
const ts = () => new Date().toISOString();
function emit(level, msg, ctx) {
  const base = `[${ts()}] ${level.toUpperCase()} ${msg}`;
  const line = ctx ? `${base} ${safe(ctx)}` : base;
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
function safe(o) { try { return JSON.stringify(o); } catch { return String(o); } }

async function toSentry(msg, ctx) {
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  try {
    const S = await import("@sentry/nextjs");
    const err = ctx && ctx.error instanceof Error ? ctx.error : new Error(typeof msg === "string" ? msg : safe(msg));
    S.captureException(err, ctx ? { extra: ctx } : undefined);
  } catch {}
}
export const logger = {
  info: (m, c) => emit("info", m, c),
  warn: (m, c) => emit("warn", m, c),
  error: (m, c) => { emit("error", m, c); toSentry(m, c); },
};
export default logger;
