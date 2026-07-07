import Link from "next/link";
import { categoryByKey } from "@/lib/categories";

function fmtViews(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n || 0);
}

function fmtDur(s) {
  const h = Math.floor((s || 0) / 3600);
  const m = Math.floor(((s || 0) % 3600) / 60);
  const sec = (s || 0) % 60;
  return h
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

function Avatar({ src, name, className = "h-8 w-8" }) {
  const initial = (name || "?").charAt(0).toUpperCase();
  return src ? (
    <img src={src} alt="" className={`${className} rounded-full object-cover`} />
  ) : (
    <span className={`grid ${className} place-items-center rounded-full text-xs font-bold`} style={{ background: "var(--panel-3)", color: "var(--brand)" }}>{initial}</span>
  );
}

export default function VideoCard({ video }) {
  const channelHref = video.channelId ? `/channel/${video.channelId}` : null;
  const category = categoryByKey(video.category);

  return (
    <div className="group block">
      <Link href={`/watch/${video.slug}`} className="block">
        <div className="relative overflow-hidden rounded-xl2" style={{ border: "1px solid var(--line)" }}>
          <img src={video.thumbnail} alt={video.title} className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          <span className="absolute bottom-2 right-2 rounded-md px-1.5 py-0.5 font-mono text-[11px]" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}>
            {video.live ? "LIVE" : fmtDur(video.durationSeconds || 0)}
          </span>
          {video.exclusive && (
            <span className="absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide" style={{ background: "var(--brand)", color: "var(--brand-ink)" }}>
              Exclusive
            </span>
          )}
          {video.live && (
            <span className="absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase" style={{ background: "var(--coral)", color: "#fff" }}>
              LIVE
            </span>
          )}
          {category && !video.live && (
            <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ background: "rgba(0,0,0,.7)", color: "#fff" }}>
              {category.icon} {category.label}
            </span>
          )}
        </div>
      </Link>

      <div className="mt-2.5 flex gap-3">
        {channelHref ? (
          <Link href={channelHref} className="mt-0.5 shrink-0">
            <Avatar src={video.channelAvatar} name={video.channelName} />
          </Link>
        ) : (
          <div className="mt-0.5 shrink-0"><Avatar src={video.channelAvatar} name={video.channelName} /></div>
        )}
        <div className="min-w-0">
          <Link href={`/watch/${video.slug}`} className="line-clamp-2 text-sm font-semibold leading-snug transition-colors group-hover:text-brand">
            {video.title}
          </Link>
          {channelHref ? (
            <Link href={channelHref} className="mt-0.5 block truncate text-xs" style={{ color: "var(--muted)" }}>{video.channelName}</Link>
          ) : (
            <div className="mt-0.5 truncate text-xs" style={{ color: "var(--muted)" }}>{video.channelName}</div>
          )}
          <div className="font-mono text-[11px]" style={{ color: "var(--muted-2)" }}>
            {fmtViews(video.views || 0)} views
          </div>
        </div>
      </div>
    </div>
  );
}
