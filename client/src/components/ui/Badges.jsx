import { STATUS_STYLES, difficultyOf } from '../../utils/format';

export function StatusBadge({ status }) {
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[status]}`}>
      {status}
    </span>
  );
}

export function DifficultyBadge({ difficulty }) {
  const d = difficultyOf(difficulty);
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${d.className}`}>{d.label}</span>;
}
