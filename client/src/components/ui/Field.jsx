export default function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div>
      {label && (
        <label className="label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-paper-faint">{hint}</p>}
      {error && <p className="mt-1 text-xs text-coral">{error}</p>}
    </div>
  );
}
