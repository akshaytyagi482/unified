import { notFound } from "next/navigation";
import ProfileView from "@/components/ProfileView";
import { enrichAchievementStats, getUserByHandle, getAchievements, getVideos } from "@/lib/data";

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

export default async function ProfilePage({ params }) {
  const { handle } = await params;
  const [user, videos] = await Promise.all([getUserByHandle(handle), getVideos()]);
  if (!user) notFound();
  const achievements = getAchievements();
  return <ProfileView user={await enrichAchievementStats(user)} achievements={achievements} videos={videos} />;
}
