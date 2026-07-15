"use client";

import { useEffect, useRef, useState } from "react";
import VideoCard from "@/components/VideoCard";

// Channel videos with sort tabs (Latest / Popular / Older) and a "Show more"
// that paginates via the YouTube API's nextPageToken. Shows 10 at a time.
const PAGE = 10;

const TABS = [
  { key: "latest", label: "Latest" },
  { key: "popular", label: "Popular" },
  { key: "older", label: "Older" },
];

export default function ChannelVideos({ channelId, initialVideos = [], initialToken = null }) {
  const [tab, setTab] = useState("latest");
  const [data, setData] = useState({
    latest: { videos: initialVideos, token: initialToken, loaded: Boolean(initialVideos.length) },
    popular: { videos: [], token: null, loaded: false },
    older: { videos: [], token: null, loaded: false },
  });
  const [visible, setVisible] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const inFlight = useRef({});

  const orderFor = (t) => (t === "popular" ? "viewCount" : "date");
  const shouldReverse = (t) => t === "older";

  async function fetchTab(tabKey, token, append) {
    const key = tabKey + "|" + (token || "");
    if (inFlight.current[key]) return;
    inFlight.current[key] = true;
    setLoading(true);
    try {
      const params = new URLSearchParams({ channelId, order: orderFor(tabKey) });
      if (token) params.set("pageToken", token);
      const res = await fetch("/api/youtube?" + params.toString(), { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({}));
      let videos = Array.isArray(res.videos) ? res.videos : [];
      if (shouldReverse(tabKey)) videos = [...videos].reverse();
      setData((cur) => ({
        ...cur,
        [tabKey]: {
          videos: append ? [...cur[tabKey].videos, ...videos] : videos,
          token: res.nextPageToken || null,
          loaded: true,
        },
      }));
    } catch {
      setData((cur) => ({ ...cur, [tabKey]: { ...cur[tabKey], loaded: true } }));
    } finally {
      setLoading(false);
      delete inFlight.current[key];
    }
  }

  // Load a tab's first page the first time it is opened (Latest is seeded by
  // the server so it renders without a request). Reads the committed `data`
  // rather than nesting the fetch inside a setState updater.
  useEffect(() => {
    if (!data[tab].loaded && !inFlight.current[tab + "|"]) fetchTab(tab, null, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const cur = data[tab];
  const shown = cur.videos.slice(0, visible);
  const hasMore = Boolean(cur.token) || visible < cur.videos.length;

  function selectTab(t) {
    if (t === tab) return;
    setTab(t);
    setVisible(PAGE);
  }

  async function showMore() {
    if (cur.token) await fetchTab(tab, cur.token, true);
    setVisible((v) => v + PAGE);
  }

  if (cur.videos.length === 0 && cur.loaded && !loading) {
    return (
      <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>
        No videos available right now.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => selectTab(t.key)} className="chip" data-active={tab === t.key ? "true" : "false"}>{t.label}</button>
        ))}
        {loading && <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>Loading…</span>}
      </div>

      {shown.length === 0 && loading ? (
        <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>Loading videos…</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
            {shown.map((v) => <VideoCard key={v.slug || v.youtubeId} video={v} />)}
          </div>
          {hasMore && (
            <div className="flex justify-center pt-2">
              <button onClick={showMore} disabled={loading} className="rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-60" style={{ border: "1px solid var(--line-2)", color: "var(--ink)" }}>
                {loading ? "Loading…" : "Show more"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
