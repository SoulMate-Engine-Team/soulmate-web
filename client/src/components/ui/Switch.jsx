// Segmented OFF | ON readout for binary settings. State is carried by the filled cell AND its word.
export default function Switch({ checked, onChange, label, hideLabel = false, className = '' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={hideLabel ? label : undefined}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-3 font-mono text-label font-semibold uppercase text-ink ${className}`}
    >
      {!hideLabel && <span>{label}</span>}
      <span className="inline-grid grid-cols-2 border border-line-strong text-micro font-semibold" aria-hidden="true">
        <span className={`px-2 py-[3px] ${checked ? 'text-ink-faint' : 'bg-raised text-ink'}`}>OFF</span>
        <span className={`px-2 py-[3px] ${checked ? 'bg-channel text-void' : 'text-ink-faint'}`}>ON</span>
      </span>
    </button>
  );
}
