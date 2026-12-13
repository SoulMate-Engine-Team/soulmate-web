export default function ErrorState({ error, onRetry }) {
  return (
    <div className="rounded-xl border border-coral/30 bg-coral/5 px-5 py-4 text-sm">
      <p className="text-coral">{error?.message || 'Something went wrong.'}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 text-paper-muted underline underline-offset-4 hover:text-paper">
          Try again
        </button>
      )}
    </div>
  );
}
