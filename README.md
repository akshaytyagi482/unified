# YouToo

A social reimagining of video — the parts people actually cheered for in the concept:
**presence, watch parties, channel clubs, bounty boards, timestamp reactions, DMs and group
chats**, wrapped in the Electric-Teal identity. Built on the **MERN** stack with **Next.js 15
(App Router) + Tailwind**, server-rendered and SEO-friendly out of the box.

This build is a deliberately **lean, low-cost, security-first MVP**. The expensive pieces
(hosted video, live streaming, voice) are scaffolded but switched **off** until real usage
justifies the cost — see *Deferred* below.

---

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
# optional realtime (presence, party sync, chat):
npm run socket         # a Socket.IO server on :4000
```

Nothing is required to explore: with no env keys set, the app serves bundled seed data, keeps
added items in an in-memory store, and offers a dev login. Add keys (below) to turn on
persistence, real Google sign-in, and feedback email.

> **First build & fonts.** Fonts use `next/font/google` (self-hosted at build time), so an
> online `npm run build` fetches them once. To build fully offline, point the three font
> imports in `app/layout.js` at a local stub that returns `{ variable }` objects.

---

## Authentication (three ways in)

Sign in at **`/login`** with any of:

- **Google** — `GET /api/auth/google` → Google consent → `/api/auth/google/callback`. This is
  also how "log in with YouTube" works: YouTube accounts *are* Google accounts.
- **Email/handle + password** — `POST /api/auth/register` and `POST /api/auth/login`.

Security details that matter here:

- Passwords are stored **only** as a salted **scrypt** hash (memory-hard KDF, Node built-in, no
  external service). Verification is **constant-time** (`crypto.timingSafeEqual`). See `lib/password.js`.
- Sessions are **httpOnly, SameSite=Lax, Secure-in-production** cookies carrying a signed
  **JWT (jose, HS256)**. See `lib/auth.js`. Set a long random `AUTH_SECRET` in production.
- The Google flow uses a random **state** value stored in an httpOnly cookie and verified on
  callback (**CSRF** protection), and only accepts **verified** Google emails.
- Login/register/feedback are **rate-limited** per identifier (`lib/redis.js`; in-memory
  fallback, or Redis when `REDIS_URL` is set).

---

## Feedback → your inbox

A visitor feedback form lives at **`/feedback`** (also linked from the nav and sidebar). It
posts to `POST /api/feedback`, which validates + rate-limits the input, optionally records it in
MongoDB, and **emails it to you** via SMTP (`lib/mail.js`, using `nodemailer`). Set `FEEDBACK_TO`
and your `SMTP_*` keys. With no SMTP configured it logs the message to the server console instead,
so nothing is lost in development.

---

## Videos are link-first (zero hosting cost)

`lib/youtube.js` accepts a YouTube link, **verifies the host**, extracts the 11-char id,
validates it against a strict charset, and **reconstructs the embed URL itself** — it never
embeds a user-supplied URL directly, so there's no iframe/injection surface. This keeps storage
and bandwidth near zero and sidesteps re-hosting/copyright concerns. Hosted uploads slot in later
(see *Deferred*) exactly where the code already expects them.

The watch page ships with a real per-viewer player (adaptive HLS via `hls.js`, with an MP4
fallback) so the signature **watch-party** experience — synced play/seek but **personal**
captions, quality, speed and filters — is fully demonstrable on royalty-free sample streams.

---

## Security posture

- **Strict security headers** on every route (`next.config.mjs`): a locked-down
  **Content-Security-Policy** (only `self` + YouTube embed/API + Google OAuth endpoints), plus
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`,
  `Permissions-Policy` (camera/mic/geolocation disabled), and **HSTS**.
- `poweredByHeader: false` — the framework/version header is hidden.
- All API routes validate and **length-clip** input, and return **generic** auth errors (they
  never reveal whether a handle exists).
- No secrets in the client bundle; all auth/mail/DB work runs in `nodejs` route handlers.

**Honest caveats.** "Secure" is a posture, not a guarantee. Real-world hardening still needs
*you* to: serve strictly over **HTTPS** on your own domain, keep `AUTH_SECRET` and all keys in a
real secret store (never in git), run behind the rate limiting / WAF your host provides, keep
dependencies patched (`npm audit`), and pen-test before you trust it with real accounts. Two
moderate advisories remain in a **transitive** `postcss` bundled inside Next itself; they resolve
when you move to a newer Next patch and can't be fixed by downgrading Next.

---

## Environment

See `.env.example`. Summary:

| Group | Keys | Effect if unset |
|---|---|---|
| Core | `MONGODB_URI`, `NEXT_PUBLIC_SITE_URL`, `AUTH_SECRET` | seed mode, dev secret |
| Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google button shows a friendly "not configured" notice; password login still works |
| Feedback email | `FEEDBACK_TO`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | feedback logs to console instead of emailing |
| Realtime | `NEXT_PUBLIC_SOCKET_URL`, `SOCKET_PORT`, `REDIS_URL` | single-instance in-memory realtime + rate limiting |

The live public-party directory needs `REDIS_URL` configured on both the Next.js app and the Socket.IO service, pointing to the same Redis database. The realtime `/health` endpoint reports whether Redis-backed party discovery is ready; without it, the app now reports discovery as unavailable instead of showing a misleading empty directory.

For Google: create an OAuth 2.0 client in Google Cloud Console and set the redirect URI to
`<NEXT_PUBLIC_SITE_URL>/api/auth/google/callback`.

---

## Deferred until it scales

These are **scaffolded but off** — no keys required, no cost, and they turn on without a rewrite:

- **Hosted uploads** — Cloudflare Stream pipeline (`lib/cloudflareStream.js`, `/api/uploads`).
- **Live streaming** — go live, live chat, viewer counts, follows (LiveKit + Cloudflare).
- **Voice channels** — LiveKit audio rooms in clubs (`lib/livekit.js`).
- **YouToo VIP + billing** — the concept's paid cosmetics/capacity tier. Deferred (no registered
  business yet); no Stripe/payment code is active in this build.

---

## Scripts

```
npm run dev      # Next dev server
npm run build    # production build
npm run start    # serve the production build
npm run seed     # seed MongoDB (requires MONGODB_URI)
npm run socket   # Socket.IO realtime server
```
