import { SITE_URL } from "@/lib/seo";
import { getClubs } from "@/lib/data";

export default async function sitemap() {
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
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  ].map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));

  const clubs = await getClubs();
  const communityRoutes = [];
  for (const club of clubs) {
    if ((club.threads || []).length || (club.description || "").trim().length >= 80) {
      communityRoutes.push({
        url: `${SITE_URL}/communities/${encodeURIComponent(club.slug)}`,
        lastModified: club.updatedAt ? new Date(club.updatedAt) : new Date(),
        changeFrequency: "daily",
        priority: 0.6,
      });
    }
    for (const thread of club.threads || []) {
      const words = `${thread.title || ""} ${thread.body || ""}`.trim().split(/\s+/).filter(Boolean).length;
      if (words < 20) continue;
      communityRoutes.push({
        url: `${SITE_URL}/communities/${encodeURIComponent(club.slug)}/${encodeURIComponent(thread._id)}`,
        lastModified: new Date(thread.updatedAt || thread.replies?.at(-1)?.at || club.updatedAt || thread.createdAt || Date.now()),
        changeFrequency: "weekly",
        priority: 0.5,
      });
      if (communityRoutes.length >= 5000) break;
    }
    if (communityRoutes.length >= 5000) break;
  }
  return [...staticRoutes, ...communityRoutes];
}
