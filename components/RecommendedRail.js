"use client";

import { ChevronRight } from "lucide-react";
import { useRef } from "react";
import VideoCard from "./VideoCard";

export default function RecommendedRail({ videos }) {
  const rail = useRef(null);
  function next() { rail.current?.scrollBy({ left: Math.max(320, rail.current.clientWidth * .8), behavior: "smooth" }); }
  return <div className="recommended-rail-wrap"><div ref={rail} className="recommended-rail">{videos.map((video) => <div className="recommended-rail-card" key={video.slug}><VideoCard video={video} /></div>)}</div><button className="recommended-next" onClick={next} aria-label="Show more recommended videos"><ChevronRight size={23} /></button></div>;
}
