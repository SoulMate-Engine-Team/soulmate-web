import { Star } from 'lucide-react';

// Read-only when onChange is not given; otherwise a keyboard-accessible radio group
export default function StarRating({ value = 0, onChange, size = 16 }) {
  if (!onChange) {
    return (
      <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} size={size} className={n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-ink-600'} />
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
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)}
          className="rounded p-0.5"
        >
          <Star size={size + 6} className={n <= value ? 'fill-amber-400 text-amber-400' : 'text-ink-500 hover:text-amber-300'} />
        </button>
      ))}
    </div>
  );
}
