// Module names are real C# identifiers, so they are set in the code font
export default function ModuleTag({ slug, active, onClick }) {
  const cls = `inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs transition-colors ${
    active ? 'border-lilac-400 bg-lilac-400/15 text-lilac-200' : 'border-ink-600 text-paper-muted'
  }`;
  if (!onClick) return <span className={cls}>{slug}</span>;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`${cls} hover:border-lilac-400 hover:text-paper`}>
      {slug}
    </button>
  );
}
