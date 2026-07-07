import MessagesApp from "@/components/MessagesApp";

export const metadata = {
  title: "Messages",
  description: "Direct messages and group chats for up to 30 friends.",
  robots: { index: false },
};

export default function MessagesPage() {
  return <MessagesApp />;
}
