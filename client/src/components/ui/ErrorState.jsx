// Error alert: signal stripes, a terminal face and one line of text
export function FaceError({ size = 24 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
      <path d="M3 3h18v18H3z" />
      <path d="M7 8l3 3M10 8l-3 3M14 8l3 3M17 8l-3 3M8 17l2-2h4l2 2" />
    </svg>
  );
}

export default function ErrorState({ error, onRetry }) {
  return (
    <div className="grid min-h-12 grid-cols-[16px_auto_1fr_auto] items-center gap-3 border border-signal bg-surface pr-3" role="alert">
      <span className="signal-stripes self-stretch" aria-hidden="true" />
      <span className="text-signal"><FaceError /></span>
      <p className="log py-3 text-ink">{error?.message || 'Something went wrong.'}</p>
      {onRetry && <button onClick={onRetry} className="btn-secondary btn-sm">Retry</button>}
    </div>
  );
}
