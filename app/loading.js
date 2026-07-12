export default function Loading() {
  return (
    <div className="grid min-h-[40vh] place-items-center" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-3">
        <span
          className="h-8 w-8 animate-spin rounded-full"
          style={{ border: "3px solid var(--panel-3)", borderTopColor: "var(--brand)" }}
        />
        <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: "var(--muted)" }}>
          loading
        </span>
      </div>
    </div>
  );
}
