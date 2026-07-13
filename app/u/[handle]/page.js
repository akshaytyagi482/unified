import { notFound } from "next/navigation";
import ProfileView from "@/components/ProfileView";
import { enrichAchievementStats, getUserByHandle, getAchievements, getVideos } from "@/lib/data";
import { getPresence } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const user = await getUserByHandle(handle);
  if (!user) return { title: "Profile not found" };
  return {
    title: `${user.name} (@${user.handle})`,
    description: user.bio || `${user.name}'s viewer profile on YouToo.`,
    alternates: { canonical: `/u/${user.handle}` },
  };
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default async function ProfilePage({ params }) {
  const { handle } = await params;
  const [user, videos, presence] = await Promise.all([getUserByHandle(handle), getVideos(), getPresence(handle)]);
  if (!user) notFound();
  const achievements = getAchievements();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: user.name,
      alternateName: `@${user.handle}`,
      description: user.bio || undefined,
      ...(user.avatar && /^https:\/\//.test(user.avatar) ? { image: user.avatar } : {}),
      url: `${SITE_URL}/u/${user.handle}`,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProfileView user={await enrichAchievementStats(user)} achievements={achievements} videos={videos} presence={presence} />
    </>
  );
}
