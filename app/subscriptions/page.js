import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getSubscriptionFeed } from "@/lib/data";
import VideoGrid from "@/components/VideoGrid";
import { connectDB } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
export const metadata = { title: "Subscriptions", robots: { index: false } };

async function getSubs(handle) {
  const conn = await connectDB();
  if (conn) {
    const Subscription = (await import("@/models/Subscription")).default;
    return (await Subscription.find({ subscriberHandle: handle }).sort({ createdAt: -1 }).lean()).map((s) => ({
      channelId: s.channelId, channelTitle: s.channelTitle, channelAvatar: s.channelAvatar || "", subscriberCount: s.subscriberCount || 0,
    }));
  }
  const { runtimeSubscriptions } = await import("@/lib/runtimeStore");
  return runtimeSubscriptions.filter((s) => s.subscriberHandle === handle);
}

function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n || 0);
}

export default async function SubscriptionsPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fsubscriptions");
  const [subs, feed] = await Promise.all([
    getSubs(session.handle),
    getSubscriptionFeed(session.handle, { channels: 6, perChannel: 4 }),
  ]);

  return (
    <div className="space-y-7">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Subscriptions</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Channels you follow and their latest uploads.</p>
      </div>

      {subs.length === 0 ? (
        <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>
          You haven&apos;t subscribed to any channels yet — hit Subscribe on any video or channel page.
        </div>
      ) : (
        <>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {subs.map((s) => (
              <Link key={s.channelId} href={`/channel/${s.channelId}`} className="w-24 shrink-0 text-center">
                {s.channelAvatar
                  ? <img src={s.channelAvatar} alt="" className="mx-auto h-16 w-16 rounded-full object-cover" style={{ border: "2px solid var(--line-2)" }} />
                  : <span className="mx-auto grid h-16 w-16 place-items-center rounded-full text-xl font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(s.channelTitle || "?").charAt(0).toUpperCase()}</span>}
                <div className="mt-1.5 truncate text-xs font-semibold">{s.channelTitle}</div>
                <div className="font-mono text-[10px]" style={{ color: "var(--muted)" }}>{fmt(s.subscriberCount)} subs</div>
              </Link>
            ))}
          </div>

          {feed.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-lg font-bold">Latest from your channels</h2>
              <VideoGrid videos={feed} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
