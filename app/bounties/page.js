import BountyBoard from "@/components/BountyBoard";
import { getBounties } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Bounty Board",
  description: "Fans submit and upvote video ideas for their favorite creators — a direct request-to-production loop.",
  alternates: { canonical: "/bounties" },
  robots: { index: false, follow: true },
};

export default async function BountiesPage() {
  const bounties = await getBounties();
  return <BountyBoard bounties={bounties} />;
}
