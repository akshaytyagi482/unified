/** @type {import('next').NextConfig} */

// Content-Security-Policy. 'unsafe-inline' on scripts is required by Next's
// inline bootstrap; tightening to a nonce-based policy is a documented
// hardening follow-up.
const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  // va.vercel-scripts.com serves the Vercel Analytics debug script in dev;
  // in production the script is first-party (/_vercel/insights/*), covered by 'self'.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""} https://www.youtube.com https://s.ytimg.com https://e.youtoo.tech https://*.clarity.ms`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  // 'self' lets the party dock embed the site's own watch page (?embed=1).
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  "connect-src 'self' https://oauth2.googleapis.com https://openidconnect.googleapis.com https://us.i.posthog.com https://us-assets.i.posthog.com https://e.youtoo.tech https://*.clarity.ms https://c.bing.com https://*.ingest.us.sentry.io https://*.ingest.sentry.io ws: wss:",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // camera/mic: self — the watch-party stage (P2P WebRTC) needs getUserMedia,
  // including inside the site's own party-dock iframe.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "yt3.ggpht.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async headers() {
    // Only the isolated ad documents can load provider scripts. Enforce
    // the sandbox even if someone opens a frame URL directly.
    const adPolicy = [
      "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox",
      "default-src 'none'",
      "script-src 'unsafe-inline' https://bicea.org https://afders.org",
      "style-src 'unsafe-inline' https:",
      "img-src data: https:",
      "font-src data: https:",
      "connect-src https:",
      "frame-src https:",
      "frame-ancestors 'self'",
      "base-uri 'none'",
      "form-action 'none'",
    ].join("; ");
    return [
      { source: "/(.*)", headers: securityHeaders },
      { source: "/sponsor-frame/:slot", headers: [
        { key: "Content-Security-Policy", value: adPolicy },
        { key: "Referrer-Policy", value: "origin" },
      ] },
    ];
  },
  async redirects() {
    return [
      { source: "/watch-parties", destination: "/parties", permanent: true },
      { source: "/bounty-board", destination: "/bounties", permanent: true },
    ];
  },
};

export default nextConfig;
