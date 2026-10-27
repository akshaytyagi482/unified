import Link from "next/link";
import { ThumbsUp } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getMyLiked } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Liked videos", robots: { index: false } };

export default async function LikedPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fliked");
  const liked = await getMyLiked(session.handle);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Liked videos</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Everything you gave a thumbs-up. Friends see these in their &quot;Liked by your friends&quot; row.</p>
      </div>
      {liked.length === 0 ? (
        <div className="rounded-xl px-4 py-6 text-sm" style={{ border: "1px solid var(--line)", color: "var(--muted)" }}>
          Nothing liked yet — hit the like button on a video you enjoy.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
          {liked.map((v) => (
            <Link key={v.slug} href={`/watch/${v.slug}`} className="group">
              <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--line)" }}>
                <div className="relative aspect-video w-full" style={{ background: "var(--panel-3)" }}>
                  {v.thumbnail && <img src={v.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                  <span className="absolute bottom-1.5 right-1.5 grid place-items-center rounded px-1.5 py-1" style={{ background: "rgba(0,0,0,.75)", color: "#fff" }}><ThumbsUp size={11} aria-hidden /></span>
                </div>
              </div>
              <div className="mt-2 line-clamp-2 text-sm font-semibold">{v.title}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
