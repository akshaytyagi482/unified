import { getVideos } from "@/lib/data";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default async function sitemap() {
  const videos = await getVideos();

  // Public, indexable routes only — private/user-specific pages (/messages,
  // /friends, /customize, /moderation) are deliberately absent and disallowed
  // in robots so the signals agree.
  const staticRoutes = [
    { path: "", priority: 1, changeFrequency: "daily" },
    { path: "/welcome", priority: 0.9, changeFrequency: "weekly" },
    { path: "/watch-youtube-together", priority: 0.9, changeFrequency: "weekly" },
    { path: "/youtube-watch-party", priority: 0.8, changeFrequency: "daily" },
    { path: "/watch2gether-alternative", priority: 0.7, changeFrequency: "daily" },
    { path: "/teleparty-alternative", priority: 0.5, changeFrequency: "daily" },
    { path: "/extensions", priority: 0.8, changeFrequency: "monthly" },
    { path: "/extensions/broken-link-checker", priority: 0.7, changeFrequency: "monthly" },
    { path: "/extensions/focus-zen", priority: 0.7, changeFrequency: "monthly" },
    { path: "/extensions/tab-screen-recorder", priority: 0.7, changeFrequency: "monthly" },
    { path: "/extensions/stilltime-screen-time-focus", priority: 0.7, changeFrequency: "monthly" },
    { path: "/extensions/privacy", priority: 0.3, changeFrequency: "yearly" },
    { path: "/feedback", priority: 0.3, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  ].map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));

  return [...staticRoutes];
}
