import { STATUS_STYLES, difficultyOf } from '../../utils/format';

// Status: a word plus a dot in its semantic colour (never colour alone)
export function StatusBadge({ status }) {
  return (
    <span className={`tag ${STATUS_STYLES[status] || ''}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}

// Difficulty: three level pips plus the word
export function DifficultyBadge({ difficulty }) {
  const d = difficultyOf(difficulty);
  return (
    <span className="tag gap-2 text-ink">
      <span className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((n) => <span key={n} className={`h-2 w-1.5 ${n <= d.level ? 'bg-channel' : 'bg-line-strong'}`} />)}
      </span>
      {d.label}
    </span>
  );
}
