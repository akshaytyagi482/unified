import { NextResponse } from "next/server";
import { users } from "@/lib/seedData";

// GET /api/presence -> who's online and what they're watching.
// In production this reads from the realtime layer (server/socket.js);
// here it returns the seed roster so the endpoint is always live.
export async function GET() {
  const roster = users
    .filter((u) => !u.isCreator)
    .map((u) => ({
      handle: u.handle,
      name: u.name,
      avatar: u.avatar,
      presence: u.presence,
    }));
  return NextResponse.json({
    online: roster.filter((u) => u.presence !== "offline").length,
    roster,
  });
}
