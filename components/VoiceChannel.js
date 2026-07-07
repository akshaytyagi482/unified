// Deferred feature. Voice channels use LiveKit (WebRTC audio rooms). The client
// join flow lives in lib/livekit.js and mints tokens via /api/livekit/token, but
// voice is OFF until usage justifies the cost. Text chat in clubs works today.
export default function VoiceChannel({ room, title }) {
  return (
    <div className="card p-5 text-center">
      <span className="mx-auto grid h-11 w-11 place-items-center rounded-full" style={{ background: "var(--panel-2)", color: "var(--brand)" }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10a7 7 0 0 1-14 0M12 17v4" />
        </svg>
      </span>
      <div className="mt-2 font-display text-base font-bold">{title || "Voice hangout"}</div>
      <p className="mx-auto mt-1 max-w-sm text-sm" style={{ color: "var(--muted)" }}>
        Live voice rooms arrive when YouToo scales — the LiveKit wiring is in place. For now, keep
        the conversation going in text chat.
      </p>
      {room && <div className="mt-2 font-mono text-[10px]" style={{ color: "var(--muted)" }}>room: {room}</div>}
      <button
        disabled
        className="mx-auto mt-3 inline-flex cursor-not-allowed rounded-full px-5 py-2 text-sm font-semibold opacity-60"
        style={{ border: "1px dashed var(--line-2)", color: "var(--muted)" }}
      >
        Join voice · coming as we grow
      </button>
    </div>
  );
}
