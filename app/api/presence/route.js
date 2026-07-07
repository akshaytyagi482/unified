import { NextResponse } from "next/server";

// Presence is sourced from the realtime layer. With no socket presence yet,
// return an empty real roster instead of demo people.
export async function GET() {
  return NextResponse.json({ online: 0, roster: [] });
}
