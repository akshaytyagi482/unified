import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <h1 className="font-display text-4xl font-extrabold" style={{ color: "var(--brand)" }}>Page not found</h1>
        <div className="mt-1 font-mono text-xs" style={{ color: "var(--muted-2)" }}>404</div>
        <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>
          That page wandered off to watch something. Let’s get you back.
        </p>
        <Link href="/" className="btn-brand mt-5 inline-block rounded-xl px-5 py-2.5 text-sm">
          Back to home
        </Link>
      </div>
    </div>
  );
}
