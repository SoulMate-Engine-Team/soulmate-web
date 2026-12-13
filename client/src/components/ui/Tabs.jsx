// Segmented control used for page-level tabs
export default function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-lg border border-ink-700 bg-ink-950 p-1">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            value === t.value ? 'bg-ink-700 text-paper' : 'text-paper-muted hover:text-paper'
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 text-paper-faint">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
