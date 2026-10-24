import { redirect } from "next/navigation";
import OnboardingInterests from "@/components/OnboardingInterests";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Pick your interests | YouToo",
  description: "Choose your fandoms to find communities and watch parties on YouToo.",
  robots: { index: false, follow: false },
};

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  return <OnboardingInterests />;
}
