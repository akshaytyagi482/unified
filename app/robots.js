const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // APIs and private/user-specific surfaces — nothing crawlable there.
        disallow: [
          "/api/",
          "/studio",
          "/messages",
          "/friends",
          "/customize",
          "/moderation",
          "/reset",
          "/verify",
          "/login",
          "/history",
          "/liked",
          "/subscriptions",
          "/search",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
