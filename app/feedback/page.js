import FeedbackForm from "@/components/FeedbackForm";

export const metadata = {
  title: "Send feedback",
  description: "Report a bug or suggest an improvement to YouToo.",
  alternates: { canonical: "/feedback" },
  robots: { index: false, follow: true },
};

export default function FeedbackPage() {
  return <FeedbackForm />;
}
