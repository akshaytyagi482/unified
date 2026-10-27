import Link from "next/link";
import { PartyPopper } from "lucide-react";
import { getPublicPartyListing } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Watch parties",
  description: "Public watch parties happening right now on YouToo — jump in and watch together.",
  alternates: { canonical: "/parties" },
  robots: { index: false, follow: true },
};

export default async function PartiesPage() {
  const { available, parties } = await getPublicPartyListing({ limit: 24 });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Watch parties</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          Public parties live right now — one tap and you&apos;re watching together. Start your own from any video and tick &quot;List publicly&quot;.
        </p>
      </div>

      {!available ? (
        <div role="status" className="rounded-xl px-4 py-10 text-center text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>
          <div className="flex justify-center" style={{ color: "var(--amber)" }}><PartyPopper size={32} aria-hidden /></div>
          <p className="mt-2">Live party discovery is temporarily unavailable.</p>
          <p className="mt-1">Your party may still be running. Please try again shortly.</p>
        </div>
      ) : parties.length === 0 ? (
        <div className="rounded-xl px-4 py-10 text-center text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>
          <div className="flex justify-center" style={{ color: "var(--brand)" }}><PartyPopper size={32} aria-hidden /></div>
          <p className="mt-2">No public parties right now.</p>
          <p className="mt-1">Open any video, hit <b style={{ color: "var(--brand)" }}>Start a watch party</b> and list it publicly — you&apos;ll show up here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {parties.map((p) => (
            <Link key={p.partyId} href={`/watch/${p.slug}?party=${encodeURIComponent(p.partyId)}`} className="group overflow-hidden rounded-xl2" style={{ border: "1px solid var(--line-2)" }}>
              <div className="relative aspect-video w-full" style={{ background: "var(--panel-3)" }}>
                {p.thumbnail && <img src={p.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>
                  <span className="presence-dot presence-watching" /> live party
                </span>
                <span className="absolute bottom-2 right-2 rounded px-1.5 py-0.5 font-mono text-[11px]" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}>{p.members} watching</span>
              </div>
              <div className="p-4">
                <div className="truncate text-sm font-semibold">{p.title || "Watch party"}</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>host @{p.hostHandle}</span>
                  <span className="rounded-full px-3 py-1 text-[11px] font-bold" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>Join party</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
