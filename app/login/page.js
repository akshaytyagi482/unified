import LoginForm from "@/components/LoginForm";

export const metadata = {
  title: "Sign in",
  description: "Sign in to YouToo with Google, YouTube, or a handle and password.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return <LoginForm />;
}
