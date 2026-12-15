// Segmented control for page-level tabs: square cells, active cell raised with a channel underline
export default function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="inline-flex max-w-full flex-wrap border border-line-strong">
      {tabs.map((t) => {
        const on = value === t.value;
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.value)}
            className={`inline-flex h-9 items-center gap-2 border-r border-line px-4 font-mono text-label font-semibold uppercase transition-colors duration-fast ease-step last:border-r-0 ${
              on ? 'bg-raised text-ink shadow-[inset_0_-3px_0_rgb(var(--channel))]' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t.label}
            {t.count !== undefined && <span className={`micro tabular-nums ${on ? 'text-channel' : 'text-ink-faint'}`}>{String(t.count).padStart(2, '0')}</span>}
          </button>
        );
      })}
    </div>
  );
}
