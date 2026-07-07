// Deferred feature. Live streaming is powered by LiveKit (webcam -> WebRTC) with
// egress to Cloudflare for scalable HLS. Tokens/rooms are wired in lib/livekit.js
// and /api/livekit, but live is OFF until real usage justifies the infra cost.
export default function GoLivePanel() {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-lg" style={{ background: "var(--panel-2)", color: "var(--live)" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" /><path d="M5 5a10 10 0 000 14M19 5a10 10 0 010 14" />
          </svg>
        </span>
        <div className="font-display text-lg font-bold">Go live</div>
      </div>
      <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
        Live streaming, live chat, viewer counts and follows land when YouToo scales. The LiveKit
        + Cloudflare pipeline is already scaffolded, so this turns on without a rewrite.
      </p>
      <button
        disabled
        className="mt-3 w-full cursor-not-allowed rounded-xl py-2.5 text-sm font-semibold opacity-60"
        style={{ border: "1px dashed var(--line-2)", color: "var(--muted)" }}
      >
        Go live · coming as we grow
      </button>
    </div>
  );
}
