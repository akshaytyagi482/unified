import { getVideos, getClubs } from "@/lib/data";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default async function sitemap() {
  const [videos, clubs] = await Promise.all([getVideos(), getClubs()]);

  const staticRoutes = ["", "/clubs", "/bounties", "/messages", "/feedback","/terms","/privacy"].map((p) => ({
    url: `${SITE_URL}${p}`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: p === "" ? 1 : 0.7,
  }));

  const videoRoutes = videos.map((v) => ({
    url: `${SITE_URL}/watch/${v.slug}`,
    lastModified: v.publishedAt ? new Date(v.publishedAt) : new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const clubRoutes = clubs.map((c) => ({
    url: `${SITE_URL}/clubs`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...videoRoutes, ...clubRoutes];
}
