import FriendsPanel from "@/components/FriendsPanel";

export const metadata = { title: "Friends" };

export default function FriendsPage() {
  return (
    <div className="mx-auto max-w-lg px-1 py-2">
      <FriendsPanel startOpen />
    </div>
  );
}
