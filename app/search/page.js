"use client";

import { SponsorSlot } from "@/components/Sponsors";
import styles from "./results.module.css";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useSocket } from "@/lib/useSocket";
import posthog from "posthog-js";

function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n || 0);
}

function Results() {
  const params = useSearchParams();
  const router = useRouter();
  const socket = useSocket();
  const q = params.get("q") || "";
  const [term, setTerm] = useState(q);
  const [debouncedTerm, setDebouncedTerm] = useState(q);
  const [tab, setTab] = useState("video");
  const [data, setData] = useState({ videos: [], channels: [], clubs: [], users: [], nextVideo: null, nextChannel: null });
  const [loading, setLoading] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);

  // If the visitor is hosting an active watch party (kept alive by the dock),
  // search results offer one-tap "add to the party playlist".
  const [hostPartyId, setHostPartyId] = useState(null);
  const [toast, setToast] = useState("");
  const searchStartedRef = useRef(false);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("youtoo-active-party");
      const hostOf = sessionStorage.getItem("youtoo-party-host");
      if (!saved || !hostOf) return;
      const partyId = new URL(JSON.parse(saved).url, window.location.origin).searchParams.get("party");
      if (partyId && partyId === hostOf) setHostPartyId(partyId);
    } catch {}
  }, []);
  const addToParty = (v) => {
    if (!hostPartyId || !socket) return;
    socket.emit("party:queue-add", { partyId: hostPartyId, video: { youtubeId: v.youtubeId, slug: v.slug || v.youtubeId, title: v.title, thumbnail: v.thumbnail } });
    setToast(`Added to party playlist: ${v.title}`);
    setTimeout(() => setToast(""), 2500);
  };

  useEffect(() => { setTerm(q); }, [q]);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedTerm(term.trim()), 350);
    return () => clearTimeout(id);
  }, [term]);

  useEffect(() => {
    const query = debouncedTerm;
    if (!query) {
      setData({ videos: [], channels: [], clubs: [], users: [], nextVideo: null, nextChannel: null });
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([
      fetch("/api/youtube?type=video&q=" + encodeURIComponent(query), { credentials: "same-origin" }).then((r) => r.json()),
      fetch("/api/youtube?type=channel&q=" + encodeURIComponent(query), { credentials: "same-origin" }).then((r) => r.json()),
      fetch("/api/search?local=1&q=" + encodeURIComponent(query), { credentials: "same-origin" }).then((r) => r.json()),
    ])
      .then(([videos, channels, local]) => {
        const vids = videos.videos || [];
        const chans = channels.channels || [];
        const clubs = local.clubs || [];
        const users = local.users || [];
        const total = vids.length + chans.length + clubs.length + users.length;
        posthog.capture("search_completed", { query: debouncedTerm, resultCount: total });
        setData({
          videos: vids,
          channels: chans,
          clubs: clubs,
          users: users,
          nextVideo: videos.nextPageToken || null,
          nextChannel: channels.nextPageToken || null,
          videoError: videos.ok ? null : videos.error,
          channelError: channels.ok ? null : channels.error,
        });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [debouncedTerm]);

  const go = () => {
    const t = term.trim();
    if (!searchStartedRef.current) {
      searchStartedRef.current = true;
      posthog.capture("search_started", { query: t });
    }
    if (t) {
      posthog.capture("search_query", { query: t, resultCount: 0 });
    }
    setDebouncedTerm(t);
    router.push("/search" + (t ? "?q=" + encodeURIComponent(t) : ""));
  };

  async function showMore() {
    const token = tab === "video" ? data.nextVideo : data.nextChannel;
    if (!token || !debouncedTerm) return;
    setMoreLoading(true);
    const d = await fetch(`/api/youtube?type=${tab}&q=${encodeURIComponent(debouncedTerm)}&pageToken=${encodeURIComponent(token)}`, { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
    setData((cur) => tab === "video"
      ? { ...cur, videos: [...cur.videos, ...(d.videos || [])], nextVideo: d.nextPageToken || null }
      : { ...cur, channels: [...cur.channels, ...(d.channels || [])], nextChannel: d.nextPageToken || null });
    setMoreLoading(false);
  }

  const empty = data && !data.videos?.length && !data.channels?.length && !data.clubs?.length && !data.users?.length;
  const nextToken = tab === "video" ? data.nextVideo : data.nextChannel;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-full px-4 py-2" style={{ background: "var(--panel)", border: "1px solid var(--line-2)", maxWidth: 520 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
        <label className="field-label flex-1">Search YouToo<input value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} onFocus={() => { if (!searchStartedRef.current) { searchStartedRef.current = true; posthog.capture("search_started", { query: term.trim() }); } }} autoFocus placeholder="Videos, channels, communities, people" className="w-full bg-transparent text-sm outline-none" style={{ color: "var(--ink)" }} /></label>
        <button onClick={go} className="btn-brand rounded-full px-3 py-1 text-xs">Search</button>
      </div>

      {!debouncedTerm ? (
        <p className="text-sm" style={{ color: "var(--muted)" }}>Search for videos, channels, communities and people.</p>
      ) : loading ? (
        <p className="text-sm" style={{ color: "var(--muted)" }}>Searching "{debouncedTerm}"...</p>
      ) : (
        <div className="space-y-8">
          {empty && <p className="text-sm" style={{ color: "var(--muted)" }}>Nothing matched "{debouncedTerm}". Try different words.</p>}

          <section className={styles.results}>
            <div className="mb-3 flex gap-2">
              <button onClick={() => setTab("video")} className="chip" data-active={tab === "video" ? "true" : "false"}>Videos</button>
              <button onClick={() => setTab("channel")} className="chip" data-active={tab === "channel" ? "true" : "false"}>Channels</button>
            </div>
            <div className={styles.columns}>
              <div className="min-w-0">
                {tab === "video" ? <VideoResults videos={data.videos} error={data.videoError} onAddToParty={hostPartyId && socket ? addToParty : null} query={debouncedTerm} /> : <ChannelResults channels={data.channels} error={data.channelError} query={debouncedTerm} />}
                {nextToken && (
                  <button onClick={showMore} disabled={moreLoading} className="mt-4 rounded-xl px-4 py-2 text-sm font-semibold" style={{ border: "1px solid var(--line-2)", color: "var(--brand)" }}>
                    {moreLoading ? "Loading..." : "Show more"}
                  </button>
                )}
              </div>
              {!empty && <aside className={styles.rail}><SponsorSlot rail /></aside>}
            </div>
          </section>

          {data?.clubs?.length > 0 && <Clubs clubs={data.clubs} query={debouncedTerm} />}
          {data?.users?.length > 0 && <People users={data.users} query={debouncedTerm} />}
        </div>
      )}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 rounded-full px-4 py-2 text-xs font-semibold shadow-lg lg:bottom-8" style={{ background: "var(--brand)", color: "var(--brand-ink)" }} role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function VideoResults({ videos, error, onAddToParty, query }) {
  if (error) return <p className="text-sm" style={{ color: "var(--muted)" }}>Video search is unavailable right now.</p>;
  if (!videos?.length) return <p className="text-sm" style={{ color: "var(--muted)" }}>No videos matched.</p>;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {videos.map((v) => (
        <Link key={v.slug} href={"/watch/" + v.slug} className="group" onClick={() => posthog.capture("search_video_clicked", { query, resultType: "video" })}>
          <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
            <div className="relative">
              <img src={v.thumbnail} alt="" loading="lazy" className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              {onAddToParty && (
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onAddToParty(v); }}
                  className="absolute bottom-2 right-2 rounded-full px-2.5 py-1 text-[11px] font-bold shadow"
                  style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
                  title="Add to your watch party's playlist"
                  aria-label={`Add ${v.title} to your watch party playlist`}
                >
                  + Party
                </button>
              )}
            </div>
            <div className="flex gap-3 p-3">
              {v.channelAvatar ? <img src={v.channelAvatar} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="grid h-9 w-9 place-items-center rounded-full text-xs font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(v.channelName || "?").charAt(0).toUpperCase()}</span>}
              <div className="min-w-0">
                <div className="line-clamp-2 text-sm font-semibold">{v.title}</div>
                <div className="mt-1 truncate font-mono text-[11px]" style={{ color: "var(--muted)" }}>{v.channelName}</div>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

function ChannelResults({ channels, error, query }) {
  if (error) return <p className="text-sm" style={{ color: "var(--muted)" }}>Channel search is unavailable right now.</p>;
  if (!channels?.length) return <p className="text-sm" style={{ color: "var(--muted)" }}>No channels matched.</p>;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {channels.map((c) => (
        <Link key={c.channelId} href={"/channel/" + c.channelId} className="card flex items-center gap-3 p-4" onClick={() => posthog.capture("search_channel_clicked", { query, resultType: "channel" })}>
          {c.channelAvatar ? <img src={c.channelAvatar} alt="" loading="lazy" className="h-14 w-14 rounded-full object-cover" /> : <span className="grid h-14 w-14 place-items-center rounded-full text-lg font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{c.title.charAt(0).toUpperCase()}</span>}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{c.title}</div>
            <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>{fmt(c.subscriberCount)} subscribers</div>
            {c.description && <div className="mt-1 line-clamp-2 text-xs" style={{ color: "var(--muted)" }}>{c.description}</div>}
          </div>
        </Link>
      ))}
    </div>
  );
}

function Clubs({ clubs, query }) {
  return (
    <section>
          <h2 className="mb-3 font-display text-lg font-bold">Communities</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {clubs.map((c) => (
          <Link key={c.slug} href={`/communities/${c.slug}`} className="group" onClick={() => posthog.capture("search_club_clicked", { query, resultType: "community" })}>
            <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
              <img src={c.banner} alt="" loading="lazy" className="h-24 w-full object-cover" />
              <div className="p-3"><div className="text-sm font-semibold">{c.name}</div><div className="mt-1 line-clamp-2 text-[11px]" style={{ color: "var(--muted)" }}>{c.description}</div></div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function People({ users, query }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-lg font-bold">People</h2>
      <div className="flex flex-wrap gap-3">
        {users.map((u) => (
          <Link key={u.handle} href={"/u/" + u.handle} className="card flex items-center gap-3 p-3" style={{ minWidth: 200 }} onClick={() => posthog.capture("search_profile_clicked", { query, resultType: "profile" })}>
            {u.avatar ? <img src={u.avatar} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full text-sm font-bold" style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{(u.name || u.handle).charAt(0).toUpperCase()}</span>}
            <div><div className="text-sm font-semibold">{u.name}</div><div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>@{u.handle}</div></div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function SearchPage() {
  return <Suspense fallback={<p className="text-sm" style={{ color: "var(--muted)" }}>Loading...</p>}><Results /></Suspense>;
}
