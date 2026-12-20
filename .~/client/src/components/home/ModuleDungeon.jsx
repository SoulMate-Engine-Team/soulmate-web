import { useMemo } from 'react';
import { Lock, Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useAchievements } from '../../context/AchievementsContext';
import { LAYERS, instrumentsFor } from '../../fx/chiptune';

// The module system as a dungeon floor plan. EngineCore is the central hall; every other module
// is a room whose door opens when you add it to your project. The project file in the hall lists
// the references, and with sound on each added module brings in an instrument.
// Every room is a toggle button, so the whole map works with a keyboard and a screen reader.
function Room({ m, added, onToggle, side, instrument }) {
  return (
    <div className={`relative flex flex-col ${side === 'top' ? 'pb-6' : 'pt-6'}`}>
      {/* corridor to the hall */}
      <span aria-hidden="true" className={`absolute left-1/2 h-6 -translate-x-1/2 ${side === 'top' ? 'bottom-0' : 'top-0'} ${added ? 'w-0.5 bg-channel' : 'w-0 border-l-2 border-dashed border-line-strong'}`} />
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={added}
        className={`group relative flex h-full flex-col border p-4 text-left transition-colors duration-fast ease-step ${
          added ? 'border-channel bg-channel/10' : 'border-line-strong bg-surface hover:border-ink'
        }`}
      >
        {/* door on the side facing the hall */}
        <span aria-hidden="true" className={`absolute left-1/2 grid h-3 w-8 -translate-x-1/2 place-items-center ${side === 'top' ? '-bottom-1.5' : '-top-1.5'} ${added ? 'bg-void' : 'border border-line-strong bg-sunken'}`}>
          {!added && <Lock size={8} className="text-ink-faint" />}
        </span>
        <span className="micro text-ink-faint">{m.category}</span>
        <span className={`mt-2 font-mono text-[14px] font-semibold ${added ? 'text-channel' : 'text-ink'}`}>{m.slug}</span>
        <span className="mt-1 line-clamp-2 text-[12px] leading-4 text-ink-muted">{m.description}</span>
        <span className="micro mt-auto flex justify-between pt-3 text-ink-faint">
          <span>{added ? 'Door open' : 'Locked'}</span>
          <span>♪ {instrument}</span>
        </span>
      </button>
    </div>
  );
}

export default function ModuleDungeon({ modules }) {
  const { modules: added, set, sound, toggle } = useSettings();
  const { unlock } = useAchievements();
  const core = modules.find((m) => m.slug === 'EngineCore') || { slug: 'EngineCore', category: 'Core', description: 'Entity system, scenes and the main loop.' };
  const rooms = modules.filter((m) => m.slug !== 'EngineCore');
  const top = rooms.slice(0, Math.ceil(rooms.length / 2));
  const bottom = rooms.slice(Math.ceil(rooms.length / 2));
  const cols = Math.max(top.length, bottom.length, 1);
  const layers = useMemo(() => instrumentsFor(added), [added]);

  const instrumentOf = (slug) => LAYERS[slug] || 'extra';

  const toggleRoom = (slug) => {
    const on = !added.includes(slug);
    const next = on ? [...added, slug] : added.filter((s) => s !== slug);
    set({ modules: next });
    if (on) window.dispatchEvent(new Event('soulmate:link'));
    if (rooms.length && rooms.every((r) => next.includes(r.slug))) unlock('dungeon');
  };

  const grid = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` };

  return (
    <div>
      <div className="grid gap-x-4 max-md:!grid-cols-1" style={grid}>
        {top.map((m) => <Room key={m.slug} m={m} side="top" added={added.includes(m.slug)} onToggle={() => toggleRoom(m.slug)} instrument={instrumentOf(m.slug)} />)}
      </div>

      {/* The central hall: EngineCore, always loaded */}
      <div className="panel panel-active grid gap-6 p-5 md:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="micro text-ink-faint">{core.category} · always loaded</p>
          <p className="mt-2 font-mono text-[16px] font-semibold text-channel">{core.slug}</p>
          <p className="mt-2 text-body-sm text-ink-muted">{core.description} Every other module is a separate library that only depends on this hall.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => toggle('sound')} aria-pressed={sound} className={sound ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>
              {sound ? <Volume2 size={14} /> : <VolumeX size={14} />} {sound ? 'Music on' : 'Play the stack'}
            </button>
            <span className="micro text-ink-faint">{String(layers.size).padStart(2, '0')} instrument{layers.size === 1 ? '' : 's'}</span>
            {added.length > 0 && <button type="button" className="micro font-semibold text-ink-faint hover:text-ink" onClick={() => set({ modules: [] })}>Lock all doors</button>}
          </div>
        </div>
        <pre className="overflow-x-auto border border-line-strong bg-sunken p-4 font-mono text-[12px] leading-5 text-ink-muted" aria-label="Project file">
          <span className="text-ink-faint">{'<!-- MyGame.csproj -->'}</span>{'\n'}
          {'<ItemGroup>\n'}
          {'  <ProjectReference Include="'}<span className="text-ink">EngineCore</span>{'" />\n'}
          {added.map((slug) => (
            <span key={slug}>{'  <ProjectReference Include="'}<span className="text-channel">{slug}</span>{'" />\n'}</span>
          ))}
          {'</ItemGroup>'}
        </pre>
      </div>

      <div className="grid gap-x-4 max-md:!grid-cols-1" style={grid}>
        {bottom.map((m) => <Room key={m.slug} m={m} side="bottom" added={added.includes(m.slug)} onToggle={() => toggleRoom(m.slug)} instrument={instrumentOf(m.slug)} />)}
      </div>
      <p className="micro mt-4 text-ink-faint">Click a room to add its module · {String(added.length).padStart(2, '0')}/{String(rooms.length).padStart(2, '0')} doors open</p>
    </div>
  );
}
