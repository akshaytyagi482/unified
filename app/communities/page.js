import ClubsBrowser from "@/components/ClubsBrowser";
import { getClubs } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Communities",
  description: "Find your people, share posts, and join conversations in YouToo Communities.",
  alternates: { canonical: "/communities" },
  robots: { index: false, follow: true },
};

export default async function CommunitiesPage() {
  const communities = await getClubs();
  return <ClubsBrowser clubs={communities} />;
}
