import { notFound } from "next/navigation";
import ClubsBrowser from "@/components/ClubsBrowser";
import { getClubBySlug, getClubs } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const community = await getClubBySlug(slug);
  if (!community) return { title: "Community not found" };
  return {
    title: `${community.name} Community`,
    description: community.description || `Join the conversation in ${community.name} on YouToo.`,
    alternates: { canonical: `/communities/${community.slug}` },
    robots: { index: false, follow: true },
  };
}

export default async function CommunityPage({ params }) {
  const { slug } = await params;
  const [community, communities] = await Promise.all([getClubBySlug(slug), getClubs()]);
  if (!community) notFound();
  return <ClubsBrowser clubs={communities} initialSlug={slug} />;
}
