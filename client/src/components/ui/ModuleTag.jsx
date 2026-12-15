// Module names are real C# identifiers, so they keep their case in the code font
export default function ModuleTag({ slug, active, onClick }) {
  const cls = `inline-flex h-6 items-center border px-2 font-mono text-[12px] leading-4 transition-colors duration-fast ease-step ${
    active ? 'border-channel bg-channel text-void' : 'border-line-strong text-ink-muted'
  }`;
  if (!onClick) return <span className={cls}>{slug}</span>;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`${cls} ${active ? '' : 'hover:border-ink hover:text-ink'}`}>
      {slug}
    </button>
  );
}
