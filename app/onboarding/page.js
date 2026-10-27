import { redirect } from "next/navigation";
import OnboardingInterests from "@/components/OnboardingInterests";
import { getSession } from "@/lib/auth";
import { safeNextPath } from "@/lib/safeRedirect";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Pick your interests | YouToo",
  description: "Choose your fandoms to find communities and watch parties on YouToo.",
  robots: { index: false, follow: false },
};

export default async function OnboardingPage({ searchParams }) {
  const session = await getSession();
  const params = await searchParams;
  const nextPath = safeNextPath(typeof params?.next === "string" ? params.next : "/");
  if (!session) redirect(`/login?next=${encodeURIComponent("/onboarding" + (nextPath !== "/" ? `?next=${encodeURIComponent(nextPath)}` : ""))}`);
  return <OnboardingInterests nextPath={nextPath} />;
}
