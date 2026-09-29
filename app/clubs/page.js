import ClubsBrowser from "@/components/ClubsBrowser";
import { getClubs } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Channel Clubs",
  description: "Public community spaces for the creators you love — fan art, discussion and hanging out.",
  alternates: { canonical: "/clubs" },
  robots: { index: false, follow: true },
};

export default async function ClubsPage() {
  const clubs = await getClubs();
  return <ClubsBrowser clubs={clubs} />;
}
