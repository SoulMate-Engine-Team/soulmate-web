// Ratings as five square pips (filled = channel). Read-only when onChange is not given;
// otherwise a keyboard-accessible radio group of numbered keys.
export default function StarRating({ value = 0, onChange, size = 16 }) {
  if (!onChange) {
    const pip = Math.max(6, Math.round(size * 0.6));
    return (
      <span className="inline-flex items-center gap-[3px]" role="img" aria-label={`${value.toFixed(1)} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} style={{ width: pip, height: pip }} className={n <= Math.round(value) ? 'bg-channel' : 'border border-line-strong'} />
        ))}
      </span>
    );
  }
  return (
    <div role="radiogroup" aria-label="Your rating" className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} out of 5`}
          onClick={() => onChange(n)}
          className={`pixel grid h-8 w-8 place-items-center border text-px-sm transition-colors duration-fast ease-step ${
            n <= value ? 'border-channel bg-channel text-void' : 'border-line-strong bg-sunken text-ink-faint hover:border-ink hover:text-ink'
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
