"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Film, Gamepad2, Headphones, Trophy, Tv, BookOpen, Sparkles } from "lucide-react";

const options = [
  { id: "anime", name: "Anime & manga", note: "Weekly episodes, watch-alongs", Icon: Tv },
  { id: "kpop", name: "K-pop", note: "Comebacks, albums, fan nights", Icon: Headphones },
  { id: "gaming", name: "Gaming", note: "Streams and co-viewing", Icon: Gamepad2 },
  { id: "movies", name: "Movies & TV", note: "Premieres and movie nights", Icon: Film },
  { id: "sports", name: "Sports", note: "Matches and live reactions", Icon: Trophy },
  { id: "music", name: "Music", note: "Albums, artists, listening rooms", Icon: Headphones },
  { id: "study", name: "Study & focus", note: "Lo-fi, coworking, focus rooms", Icon: BookOpen },
];

export default function OnboardingInterests({ nextPath = "/" }) {
  const router = useRouter();
  const [selected, setSelected] = useState([]);
  const [joined, setJoined] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/onboarding", { credentials: "same-origin" }).then((response) => response.json()),
      fetch("/api/clubs", { credentials: "same-origin" }).then((response) => response.json()),
    ]).then(([profile, data]) => {
      if (profile.ok) { setSelected(profile.interests || []); setSaved(profile.completed); }
      setCommunities(data.clubs || []);
    }).catch(() => {});
  }, []);

  function toggle(id) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  async function finish() {
    if (!selected.length || busy) return;
    setBusy(true); setError("");
    const result = await fetch("/api/onboarding", {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
      body: JSON.stringify({ interests: selected }),
    }).then((response) => response.json()).catch(() => ({}));
    setBusy(false);
    if (!result.ok) { setError(result.error || "Could not save your interests. Please try again."); return; }
    setJoined(result.joined || []); setSaved(true);
  }

  return <main className="mx-auto max-w-3xl py-8 sm:py-14">
    <div className="mb-7 flex items-center gap-2 text-xs font-mono uppercase tracking-widest" style={{ color: "var(--brand)" }}><Sparkles size={15} /> Make YouToo yours</div>
    <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">What do you love watching?</h1>
    <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: "var(--muted)" }}>Pick a few interests. We’ll use them to suggest communities and help you find your first watch party.</p>

    <div className="mt-7 grid gap-3 sm:grid-cols-2">
      {options.map(({ id, name, note, Icon }) => {
        const active = selected.includes(id);
        return <button key={id} type="button" onClick={() => toggle(id)} aria-pressed={active} className="card flex items-center gap-3 p-4 text-left transition-colors" style={{ borderColor: active ? "var(--brand)" : "var(--line-2)", background: active ? "var(--panel-2)" : undefined }}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: "var(--panel-3)", color: active ? "var(--brand)" : "var(--muted)" }}><Icon size={19} /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{name}</span><span className="mt-0.5 block text-xs" style={{ color: "var(--muted)" }}>{note}</span></span>
          <span className="grid h-5 w-5 place-items-center rounded-full text-xs" style={{ border: `1px solid ${active ? "var(--brand)" : "var(--line-2)"}`, color: "var(--brand)", background: active ? "var(--brand)" : "transparent" }}>{active ? "✓" : ""}</span>
        </button>;
      })}
    </div>

    {error && <p role="alert" className="mt-4 text-sm" style={{ color: "var(--coral)" }}>{error}</p>}
    {!saved ? <div className="mt-7 flex flex-wrap items-center gap-3"><button onClick={finish} disabled={!selected.length || busy} className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-50">{busy ? "Saving…" : "Continue"}<ArrowRight size={16} /></button><span className="text-xs" style={{ color: "var(--muted-2)" }}>Choose at least one to get started.</span></div> : <div className="mt-7 rounded-2xl p-5" style={{ background: "var(--panel)", border: "1px solid var(--line-2)" }}>
      <h2 className="font-display text-lg font-bold">You’re ready to find your people</h2>
      {joined.length ? <><p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>We found a few communities that match your interests:</p><div className="mt-3 flex flex-wrap gap-2">{joined.map((slug) => { const club = communities.find((item) => item.slug === slug); return <Link key={slug} href={`/communities/${encodeURIComponent(slug)}`} className="chip" style={{ color: "var(--brand)" }}>{club?.name || slug}</Link>; })}</div></> : <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>No matching communities yet. You can explore existing ones or start a community for your fandom.</p>}
      <div className="mt-4 flex flex-wrap gap-3"><button onClick={() => router.push(nextPath)} className="btn-brand rounded-xl px-4 py-2.5 text-sm font-bold">{nextPath === "/" ? "Explore YouToo" : "Continue where you left off"}</button><Link href="/parties" className="rounded-xl px-4 py-2.5 text-sm font-semibold" style={{ border: "1px solid var(--line-2)" }}>See live parties</Link></div>
    </div>}
    <p className="mt-8 text-xs" style={{ color: "var(--muted-2)" }}>You can change your interests later. We’ll only auto-join public communities that match what you selected.</p>
  </main>;
}
