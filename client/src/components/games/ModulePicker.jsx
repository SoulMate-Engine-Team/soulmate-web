import { useModules } from '../../hooks/useModules';
import ModuleTag from '../ui/ModuleTag';

// Lets authors tick the engine modules their game or tutorial uses, grouped by category
export default function ModulePicker({ value, onChange }) {
  const modules = useModules();
  const groups = modules.reduce((acc, m) => ({ ...acc, [m.category]: [...(acc[m.category] || []), m] }), {});
  const toggle = (slug) => onChange(value.includes(slug) ? value.filter((s) => s !== slug) : [...value, slug]);
  return (
    <div className="space-y-3 rounded-lg border border-ink-600 bg-ink-950 p-4">
      {Object.entries(groups).map(([category, mods]) => (
        <div key={category} className="flex flex-wrap items-center gap-2">
          <span className="w-24 shrink-0 text-xs text-paper-faint">{category}</span>
          {mods.map((m) => (
            <span key={m.slug} title={m.description}>
              <ModuleTag slug={m.slug} active={value.includes(m.slug)} onClick={() => toggle(m.slug)} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
