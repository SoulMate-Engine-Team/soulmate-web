export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center gap-3 py-16 text-paper-muted" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-600 border-t-lilac-400" />
      {label}
    </div>
  );
}
