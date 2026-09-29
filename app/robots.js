import { SITE_URL } from "@/lib/seo";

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
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
