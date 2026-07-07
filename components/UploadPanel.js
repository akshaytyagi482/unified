// Deferred feature. Real uploads use Cloudflare Stream (browser upload ->
// transcode -> HLS); that pipeline is wired in lib/cloudflareStream.js and the
// /api/uploads routes but intentionally OFF until usage justifies the cost.
// Until then YouToo is link-first: the library is built from shared video links.
export default function UploadPanel() {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-lg" style={{ background: "var(--panel-2)", color: "var(--brand)" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
          </svg>
        </span>
        <div className="font-display text-lg font-bold">Upload a video</div>
      </div>
      <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
        Hosted uploads arrive when YouToo scales — the Cloudflare Stream pipeline is already
        wired and switches on with a key. For now the library is link-first, so anything can be
        added instantly with zero storage cost.
      </p>
      <button
        disabled
        className="mt-3 w-full cursor-not-allowed rounded-xl py-2.5 text-sm font-semibold opacity-60"
        style={{ border: "1px dashed var(--line-2)", color: "var(--muted)" }}
      >
        Hosted upload · coming as we grow
      </button>
    </div>
  );
}
