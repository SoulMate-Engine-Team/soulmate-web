import { pad } from '../../utils/format';

// A numbered form block: frame with a "01 · TITLE" head, an optional note, then the fields
export default function FormSection({ n, title, note, children }) {
  return (
    <section className="panel">
      <div className="panel-head justify-start">
        <span className="pixel text-px-sm text-channel">{pad(n)}</span>
        <h2 className="label mb-0 text-ink">{title}</h2>
      </div>
      <div className="p-5">
        {note && <p className="-mt-1 mb-4 text-body-sm text-ink-muted">{note}</p>}
        {children}
      </div>
    </section>
  );
}
