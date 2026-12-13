import { useState } from 'react';

// Chart colours validated for the dark surface (OKLCH lightness band, colour-blind separation, contrast)
export const SERIES = { a: '#9583FA', b: '#C9871A' };
export const GRID = '#2C3152';
export const AXIS_TEXT = '#A3A6C2';
export const SURFACE = '#191D35';

export const axisProps = {
  stroke: GRID,
  tick: { fill: AXIS_TEXT, fontSize: 12 },
  tickLine: false
};

// Shared tooltip: text in text colours, identity carried by a colour swatch
export function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-ink-600 bg-ink-950 px-3 py-2 text-xs shadow-xl">
      <p className="mb-1 font-semibold text-paper">{labelFormatter ? labelFormatter(label) : label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-paper-muted">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color || p.fill }} />
          {p.name}: <span className="font-semibold text-paper">{Number(p.value).toLocaleString()}</span>
        </p>
      ))}
    </div>
  );
}

export function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-paper-muted">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} /> {i.label}
        </span>
      ))}
    </div>
  );
}

/** A panel with a title, an optional legend and a Chart / Table switch so no data is colour-only. */
export default function ChartCard({ title, subtitle, legend, table, children, className = '' }) {
  const [view, setView] = useState('chart');
  return (
    <section className={`panel p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-paper-muted">{subtitle}</p>}
        </div>
        {table && (
          <div className="inline-flex rounded-md border border-ink-700 p-0.5 text-xs">
            {['chart', 'table'].map((v) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                className={`rounded px-2 py-1 capitalize ${view === v ? 'bg-ink-700 text-paper' : 'text-paper-muted hover:text-paper'}`}>
                {v}
              </button>
            ))}
          </div>
        )}
      </div>
      {legend && view === 'chart' && <div className="mt-3"><Legend items={legend} /></div>}
      <div className="mt-4">{view === 'chart' ? children : table}</div>
    </section>
  );
}

export function DataTable({ columns, rows }) {
  return (
    <div className="max-h-80 overflow-auto">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 bg-ink-850 text-paper-faint">
          <tr>{columns.map((c) => <th key={c.key} className={`py-2 pr-4 font-medium ${c.numeric ? 'text-right' : ''}`}>{c.label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-ink-700">
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.key} className={`py-2 pr-4 ${c.numeric ? 'text-right tabular-nums' : ''}`}>{c.format ? c.format(r[c.key], r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
