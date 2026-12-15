// Loading state as one terminal log line with a stepped spinner: LOADING ........ |
export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="log flex max-w-md items-center gap-2 py-16 text-ink-muted" role="status">
      <span className="shrink-0">{label}</span>
      <span className="h-px flex-1 border-b border-dotted border-line-strong" aria-hidden="true" />
      <span className="spin text-channel" aria-hidden="true" />
    </div>
  );
}
