export default function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div>
      {label && <label className="label" htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && !error && <p className="mt-2 text-[12px] leading-4 text-ink-faint">{hint}</p>}
      {error && <p className="mt-2 text-[12px] font-medium leading-4 text-signal" role="alert">ERR · {error}</p>}
    </div>
  );
}
