import { useState } from 'react';

// Chart colours: the analytics channel (trace blue) + ink. They differ in lightness, not hue alone.
export const SERIES = { a: '#4c8dff', b: '#ecebe4' };
export const GRID = '#2c2c31';
export const AXIS_TEXT = '#a3a29b';
export const SURFACE = '#131315';
export const MONO = '"IBM Plex Mono", ui-monospace, monospace';

export const axisProps = {
  stroke: '#6a6a71',
  tick: { fill: AXIS_TEXT, fontSize: 11, fontFamily: MONO },
  tickLine: false
};

// Shared tooltip: square swatches, tabular numbers
export function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="border border-line-strong bg-sunken px-3 py-2 font-mono text-[12px] leading-5">
      <p className="micro mb-1 text-ink">{labelFormatter ? labelFormatter(label) : label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-ink-muted">
          <span className="h-2 w-2" style={{ background: p.color || p.fill }} />
          {p.name} <span className="ml-auto pl-3 font-semibold tabular-nums text-ink">{Number(p.value).toLocaleString()}</span>
        </p>
      ))}
    </div>
  );
}

export function Legend({ items }) {
  return (
    <div className="micro flex flex-wrap gap-4 text-ink-muted">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-2">
          <span className="h-2 w-2" style={{ background: i.color }} /> {i.label}
        </span>
      ))}
    </div>
  );
}

/** A frame with a title, an optional legend and a Chart / Table switch so no data is colour-only. */
export default function ChartCard({ title, subtitle, legend, table, children, className = '' }) {
  const [view, setView] = useState('chart');
  return (
    <section className={`panel ${className}`}>
      <header className="panel-head flex-wrap py-3">
        <div className="min-w-0">
          <h2 className="headline text-title-sm">{title}</h2>
          {subtitle && <p className="mt-1 text-[12px] leading-4 text-ink-faint">{subtitle}</p>}
        </div>
        {table && (
          <div className="inline-grid grid-cols-2 border border-line-strong" role="group" aria-label="View">
            {['chart', 'table'].map((v) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                className={`micro h-7 px-3 font-semibold ${view === v ? 'bg-raised text-ink shadow-[inset_0_-2px_0_rgb(var(--channel))]' : 'text-ink-faint hover:text-ink'}`}>
                {v}
              </button>
            ))}
          </div>
        )}
      </header>
      <div className="p-5">
        {legend && view === 'chart' && <div className="mb-4"><Legend items={legend} /></div>}
        {view === 'chart' ? children : table}
      </div>
    </section>
  );
}

export function DataTable({ columns, rows }) {
  return (
    <div className="max-h-80 overflow-auto">
      <table className="w-full text-left">
        <thead className="sticky top-0 bg-surface">
          <tr>{columns.map((c) => <th key={c.key} className={`label mb-0 border-b border-line-strong py-2 pr-4 text-ink-faint ${c.numeric ? 'text-right' : ''}`}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-dotted border-line">
              {columns.map((c) => (
                <td key={c.key} className={`h-10 pr-4 text-body-sm ${c.numeric ? 'text-right font-medium tabular-nums text-ink' : 'text-ink-muted'}`}>{c.format ? c.format(r[c.key], r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
