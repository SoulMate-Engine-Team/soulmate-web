import { useModules } from '../../hooks/useModules';
import ModuleTag from '../ui/ModuleTag';

// Lets authors tick the engine modules their game or tutorial uses, grouped by category
export default function ModulePicker({ value, onChange }) {
  const modules = useModules();
  const groups = modules.reduce((acc, m) => ({ ...acc, [m.category]: [...(acc[m.category] || []), m] }), {});
  const toggle = (slug) => onChange(value.includes(slug) ? value.filter((s) => s !== slug) : [...value, slug]);
  return (
    <div className="divide-y divide-line border border-line-strong bg-sunken">
      {Object.entries(groups).map(([category, mods]) => (
        <div key={category} className="flex flex-wrap items-center gap-2 px-4 py-3">
          <span className="micro w-28 shrink-0 text-ink-faint">{category}</span>
          {mods.map((m) => (
            <span key={m.slug} title={m.description}>
              <ModuleTag slug={m.slug} active={value.includes(m.slug)} onClick={() => toggle(m.slug)} />
            </span>
          ))}
        </div>
      ))}
      {modules.length === 0 && <p className="log px-4 py-3 text-ink-faint">Loading modules<span className="spin" /></p>}
      <p className="micro px-4 py-2 text-ink-faint">{String(value.length).padStart(2, '0')} selected</p>
    </div>
  );
}
