// Decorative PCB trace bundle (2px, 8px pitch, 45° bends, dot and pad terminals). Hidden below 640px.
export default function TraceConnector({ className = '' }) {
  return (
    <svg className={`hidden h-auto w-full sm:block ${className}`} viewBox="0 0 1232 56" aria-hidden="true">
      <g fill="none" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" className="stroke-channel">
        <path d="M1000 0V16L976 40H424" />
        <path d="M1008 0V20L980 48H604" />
      </g>
      <path d="M1016 0V24L984 56" fill="none" strokeWidth="2" className="stroke-line-strong" />
      <circle cx="420" cy="40" r="4" strokeWidth="2" className="fill-void stroke-channel" />
      <rect x="594" y="43" width="10" height="10" className="fill-channel" />
    </svg>
  );
}
