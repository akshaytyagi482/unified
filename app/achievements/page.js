import { getAchievements } from "@/lib/data";

export const metadata = {
  title: "Achievements",
  description: "Your viewer and creator milestones on YouToo — watch hours, watch parties, friends made, subscriber goals and more.",
  alternates: { canonical: "/achievements" },
};

function Card({ a }) {
  const icon = a.icon || a.em || "🏅";
  const name = a.name || a.title || "Achievement";
  const desc = a.description || a.desc || "";
  const p = a.progress ?? a.p ?? (a.done ? 100 : 0);
  return (
    <div className="card flex gap-3 p-4">
      <div className="text-2xl">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold">
          {name} {p >= 100 && <span style={{ color: "var(--online)" }}>✓</span>}
        </div>
        <div className="text-xs" style={{ color: "var(--muted)" }}>{desc}</div>
        <div className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: "var(--panel-3, var(--panel-2))" }}>
          <div className="h-full rounded-full" style={{ width: p + "%", background: "var(--brand)" }} />
        </div>
      </div>
    </div>
  );
}

export default function AchievementsPage() {
  const viewer = getAchievements() || [];
  const creator = [
    { title: "1K Subscribers", desc: "Channel growth", progress: 100 },
    { title: "100K Watch Hours", desc: "Audience reach", progress: 64 },
    { title: "50 Uploads", desc: "Consistency", progress: 82 },
    { title: "Trending #1", desc: "A video hit the front page", progress: 40 },
  ];
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">Achievements</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        Gamified for viewers and creators — your milestones show on your profile.
      </p>

      <div className="mt-5 inline-flex rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wide"
        style={{ background: "var(--panel-2)", color: "var(--brand)" }}>Viewer track</div>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {viewer.map((a, i) => <Card key={i} a={a} />)}
      </div>

      <div className="mt-8 inline-flex rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wide"
        style={{ background: "var(--panel-2)", color: "var(--amber, #FFC94A)" }}>Creator track</div>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {creator.map((a, i) => <Card key={i} a={a} />)}
      </div>
    </div>
  );
}
