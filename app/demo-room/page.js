import DemoRoom from "@/components/DemoRoom";

export const metadata = {
  title: "Try the YouToo Demo Room",
  description: "Step inside a YouToo demo watch party. Try chat, reactions, the friends list, and shared video discovery without signing in.",
  alternates: { canonical: "/demo-room" },
  robots: { index: false, follow: true },
};

export default function DemoRoomPage() {
  return <DemoRoom />;
}
