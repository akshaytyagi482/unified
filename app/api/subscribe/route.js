export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { runtimeSubscriptions } from "@/lib/runtimeStore";
import { createPostHogClient } from "@/lib/posthog";

const cleanSub = (s) => ({
  id: String(s._id || `${s.subscriberHandle}:${s.channelId}`),
  channelId: s.channelId,
  channelTitle: s.channelTitle,
  channelAvatar: s.channelAvatar || "",
  subscriberCount: s.subscriberCount || 0,
});

export async function GET(req) {
  const url = new URL(req.url);
  const owner = String(url.searchParams.get("owner") || "").toLowerCase().trim();
  const channelId = String(url.searchParams.get("channelId") || "").trim();
  const session = await getSession();
  const handle = owner || session?.handle;
  if (!handle) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const conn = await connectDB();
  if (conn) {
    const Subscription = (await import("@/models/Subscription")).default;
    if (channelId) {
      const sub = session ? await Subscription.findOne({ subscriberHandle: session.handle, channelId }).lean() : null;
      return Response.json({ ok: true, subscribed: !!sub });
    }
    const rows = await Subscription.find({ subscriberHandle: handle }).sort({ createdAt: -1 }).lean();
    return Response.json({ ok: true, subscriptions: rows.map(cleanSub) });
  }
  if (channelId) return Response.json({ ok: true, subscribed: runtimeSubscriptions.some((s) => s.subscriberHandle === session?.handle && s.channelId === channelId) });
  return Response.json({ ok: true, subscriptions: runtimeSubscriptions.filter((s) => s.subscriberHandle === handle).map(cleanSub) });
}

export async function POST(req) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "auth required" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const channelId = String(b.channelId || "").trim();
  if (!channelId) return Response.json({ ok: false, error: "channel required" }, { status: 400 });
  const doc = {
    subscriberHandle: session.handle,
    channelId,
    channelTitle: String(b.channelTitle || "YouTube channel").slice(0, 200),
    channelAvatar: String(b.channelAvatar || ""),
    subscriberCount: Number(b.subscriberCount || 0),
  };
  const captureSubscriptionToggle = async (subscribed) => {
    const posthog = createPostHogClient();
    posthog.capture({
      distinctId: session.handle,
      event: "channel_subscription_toggled",
      properties: { subscribed },
    });
    await posthog.shutdown();
  };
  const conn = await connectDB();
  if (conn) {
    const Subscription = (await import("@/models/Subscription")).default;
    const existing = await Subscription.findOne({ subscriberHandle: session.handle, channelId });
    if (existing) {
      await existing.deleteOne();
      await captureSubscriptionToggle(false);
      return Response.json({ ok: true, subscribed: false });
    }
    await Subscription.create(doc);
    await captureSubscriptionToggle(true);
    return Response.json({ ok: true, subscribed: true });
  }
  const i = runtimeSubscriptions.findIndex((s) => s.subscriberHandle === session.handle && s.channelId === channelId);
  if (i >= 0) {
    runtimeSubscriptions.splice(i, 1);
    await captureSubscriptionToggle(false);
    return Response.json({ ok: true, subscribed: false });
  }
  runtimeSubscriptions.unshift({ _id: "sub_" + Math.random().toString(36).slice(2, 8), ...doc });
  await captureSubscriptionToggle(true);
  return Response.json({ ok: true, subscribed: true });
}
