"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function Results() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") || "";
  const [term, setTerm] = useState(q);
  const [debouncedTerm, setDebouncedTerm] = useState(q);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { setTerm(q); }, [q]);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedTerm(term.trim()), 350);
    return () => clearTimeout(id);
  }, [term]);

  useEffect(() => {
    const query = debouncedTerm;
    if (!query) { setData(null); setLoading(false); return; }
    setLoading(true);
    Promise.all([
      fetch("/api/youtube?q=" + encodeURIComponent(query), { credentials: "same-origin" }).then((r) => r.json()),
      fetch("/api/search?local=1&q=" + encodeURIComponent(query), { credentials: "same-origin" }).then((r) => r.json()),
    ])
      .then(([yt, local]) => {
        setData({
          ok: yt.ok || local.ok,
          q: query,
          videos: yt.videos || [],
          clubs: local.clubs || [],
          users: local.users || [],
          videoError: yt.ok ? null : yt.error,
        });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [debouncedTerm]);

  const go = () => {
    const t = term.trim();
    setDebouncedTerm(t);
    router.push("/search" + (t ? "?q=" + encodeURIComponent(t) : ""));
  };
  const empty = data && !data.videos?.length && !data.clubs?.length && !data.users?.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-full px-4 py-2" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", maxWidth: 520 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
        <input value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} autoFocus placeholder="Search videos, clubs, people..." className="w-full bg-transparent text-sm outline-none" style={{ color: "var(--ink)" }} />
        <button onClick={go} className="btn-brand rounded-full px-3 py-1 text-xs">Search</button>
      </div>

      {!debouncedTerm ? (
        <p className="text-sm" style={{ color: "var(--muted)" }}>Search for videos, clubs and people.</p>
      ) : loading ? (
        <p className="text-sm" style={{ color: "var(--muted)" }}>Searching "{debouncedTerm}"...</p>
      ) : (
        <div className="space-y-8">
          {empty && <p className="text-sm" style={{ color: "var(--muted)" }}>Nothing matched "{debouncedTerm}". Try different words.</p>}

          <section>
            <h2 className="mb-3 font-display text-lg font-bold">Videos</h2>
            {data?.videoError && <p className="mb-3 text-xs" style={{ color: "var(--muted)" }}>Video search is using local fallback right now.</p>}
            {data?.videos?.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.videos.map((v) => (
                  <Link key={v.slug} href={"/watch/" + v.slug} className="group">
                    <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
                      <img src={v.thumbnail} alt="" loading="lazy" className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="p-3">
                        <div className="line-clamp-2 text-sm font-semibold">{v.title}</div>
                        <div className="mt-1 font-mono text-[11px]" style={{ color: "var(--muted)" }}>{v.channelName}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              !empty && <p className="text-sm" style={{ color: "var(--muted)" }}>No videos matched.</p>
            )}
          </section>

          {data?.clubs?.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-lg font-bold">Clubs</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.clubs.map((c) => (
                  <Link key={c.slug} href="/clubs" className="group">
                    <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
                      <img src={c.banner} alt="" loading="lazy" className="h-24 w-full object-cover" />
                      <div className="p-3">
                        <div className="text-sm font-semibold">{c.name}</div>
                        <div className="mt-1 line-clamp-2 text-[11px]" style={{ color: "var(--muted)" }}>{c.description}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {data?.users?.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-lg font-bold">People</h2>
              <div className="flex flex-wrap gap-3">
                {data.users.map((u) => (
                  <Link key={u.handle} href={"/u/" + u.handle} className="card flex items-center gap-3 p-3" style={{ minWidth: 200 }}>
                    {u.avatar ? <img src={u.avatar} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full text-sm font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(u.name || u.handle).charAt(0).toUpperCase()}</span>}
                    <div>
                      <div className="text-sm font-semibold">{u.name}</div>
                      <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>@{u.handle}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return <Suspense fallback={<p className="text-sm" style={{ color: "var(--muted)" }}>Loading...</p>}><Results /></Suspense>;
}
