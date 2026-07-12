import { getAchievements, getBounties, getUserByHandle } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { achievementProgress } from "@/lib/achievements";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Achievements",
  description: "Your viewer and creator milestones on YouToo — watch hours, watch parties, friends made, subscriber goals and more.",
  alternates: { canonical: "/achievements" },
};

function Card({ a, p }) {
  const icon = a.icon || "🏅";
  return (
    <div className="card flex gap-3 p-4">
      <div className="text-2xl">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold">
          {a.title} {p >= 100 && <span style={{ color: "var(--online)" }}>✓</span>}
        </div>
        <div className="text-xs" style={{ color: "var(--muted)" }}>{a.description}</div>
        <div className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: "var(--panel-3, var(--panel-2))" }}>
          <div className="h-full rounded-full" style={{ width: p + "%", background: "var(--brand)" }} />
        </div>
      </div>
    </div>
  );
}

export default async function AchievementsPage() {
  const session = await getSession();
  const all = getAchievements() || [];
  const viewer = all.filter((a) => a.audience === "viewer");
  const creator = all.filter((a) => a.audience === "creator");

  let user = null;
  if (session) {
    user = await getUserByHandle(session.handle);
    if (user) {
      // "Bounty Hero" counts bounties this creator marked fulfilled.
      const bounties = await getBounties();
      user = { ...user, bountiesFulfilled: bounties.filter((b) => b.creatorHandle === session.handle && b.status === "fulfilled").length };
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">Achievements</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        {user ? "Your milestones — they grow as you watch, react and host." : "Gamified for viewers and creators. Sign in to start earning."}
      </p>

      <div className="mt-5 inline-flex rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wide"
        style={{ background: "var(--panel-2)", color: "var(--brand)" }}>Viewer track</div>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {viewer.map((a) => <Card key={a.key} a={a} p={achievementProgress(user, a).pct} />)}
      </div>

      <div className="mt-8 inline-flex rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wide"
        style={{ background: "var(--panel-2)", color: "var(--amber, #FFC94A)" }}>Creator track</div>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {creator.map((a) => <Card key={a.key} a={a} p={achievementProgress(user, a).pct} />)}
      </div>
    </div>
  );
}
