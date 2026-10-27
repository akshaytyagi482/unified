import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getBounties, getAchievements, getVideos, getUserByHandle } from "@/lib/data";
import UploadPanel from "@/components/UploadPanel";
import GoLivePanel from "@/components/GoLivePanel";
import AddVideoByLink from "@/components/AddVideoByLink";
import MyVideos from "@/components/MyVideos";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Your channel",
  description: "Add videos by link, manage your channel, fan bounties and milestones.",
  robots: { index: false },
};

function Metric({ label, value, delta }) {
  return (
    <div className="card p-4">
      <div className="text-[11px] uppercase tracking-wide" style={{ color: "var(--muted)" }}>{label}</div>
      <div className="mt-1 font-display text-2xl font-extrabold">{value}</div>
      {delta && <div className="font-mono text-[11px]" style={{ color: "var(--brand)" }}>{delta}</div>}
    </div>
  );
}

export default async function StudioPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fstudio");
  const handle = session.handle;

  const [bounties, videos, creator] = await Promise.all([getBounties(), getVideos(), getUserByHandle(handle)]);
  const myVideos = videos.filter((v) => v.channelHandle === handle);
  const myBounties = bounties.filter((b) => b.creatorHandle === handle);
  const creatorAchievements = getAchievements().filter((a) => a.audience === "creator");

  const name = creator?.name || session.name || handle;
  const avatar = creator?.avatar;
  const subs = creator?.subscriberCount || 0;
  const totalViews = myVideos.reduce((s, v) => s + (v.views || 0), 0);

  return (
    <div className="space-y-7">
      <div className="rounded-xl px-3 py-2 text-xs" style={{ background: "var(--panel-2)", border: "1px solid var(--line)", color: "var(--muted)" }}>
        <b style={{ color: "var(--ink)" }}>Your channel</b> — where you add videos and manage your presence, separate from your
        <Link href={`/u/${handle}`} style={{ color: "var(--brand)" }}> viewer profile</Link>.
      </div>

      <div className="flex items-center gap-4">
        {avatar ? (
          <img src={avatar} alt="" className="h-14 w-14 rounded-full object-cover" style={{ border: "2px solid var(--brand)" }} />
        ) : (
          <span className="grid h-14 w-14 place-items-center rounded-full text-xl font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)", border: "2px solid var(--brand)" }}>{name.charAt(0).toUpperCase()}</span>
        )}
        <div>
          <h1 className="font-display text-2xl font-extrabold">{name}</h1>
          <div className="font-mono text-xs" style={{ color: "var(--muted)" }}>@{handle} · channel dashboard</div>
        </div>
      </div>

      {/* Add a video by link — the real, working create path */}
      <AddVideoByLink />

      {/* Deferred create surfaces */}
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>Coming as we grow</div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <UploadPanel />
          <GoLivePanel />
        </div>
      </div>

      {/* Real stats (from your data) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric label="Subscribers" value={subs.toLocaleString()} />
        <Metric label="Your videos" value={myVideos.length.toLocaleString()} />
        <Metric label="Total views" value={totalViews.toLocaleString()} />
        <Metric label="Watch time" value="—" />
      </div>

      {/* Recent uploads */}
      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Your videos</h2>
        <MyVideos videos={myVideos} />
      </section>

      {/* Fan bounties for this creator */}
      <section>
        <h2 className="mb-1 font-display text-lg font-bold">Fan bounties</h2>
        <p className="mb-3 text-xs" style={{ color: "var(--muted)" }}>Requests from your community, ranked by votes.</p>
        {myBounties.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--muted)" }}>No bounties directed at your channel yet.</p>
        ) : (
          <div className="space-y-2">
            {myBounties.map((b) => (
              <div key={b._id || b.title} className="card flex items-center gap-3 p-3">
                <span className="grid w-12 shrink-0 place-items-center rounded-lg py-1 font-mono text-sm font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{b.votes}</span>
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{b.title}</div><div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{b.status}</div></div>
                <Link href="/bounties" className="btn-brand rounded-lg px-3 py-1.5 text-xs">Manage</Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Creator achievements */}
      <section>
        <h2 className="mb-3 font-display text-lg font-bold">Milestones</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {creatorAchievements.map((a) => {
            const pct = Math.min(100, Math.round((subs / (a.threshold || 1)) * 100));
            const unlocked = subs >= (a.threshold || 0);
            return (
              <div key={a.key} className="card flex items-center gap-4 p-4">
                <div className="grid h-12 w-12 place-items-center rounded-xl text-2xl" style={{ background: "var(--panel-3)" }}>{a.icon}</div>
                <div className="flex-1">
                  <h3 className="font-semibold">{a.title}</h3>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>{a.description}</p>
                  {unlocked ? (
                    <div className="mt-1 font-mono text-[10px]" style={{ color: "var(--brand)" }}>unlocked ✓</div>
                  ) : (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--panel-3)" }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--brand)" }} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
