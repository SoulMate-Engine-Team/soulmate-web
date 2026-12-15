import { useEffect, useState } from 'react';

// Two-step destructive button: first click arms it, second click confirms. No browser dialogs.
export default function ConfirmButton({ onConfirm, children, confirmLabel = 'Click again to confirm', className = 'btn-danger', disabled }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={disabled}
      className={`${className} ${armed ? '!text-signal' : ''}`}
      aria-live="polite"
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirmLabel : children}
    </button>
  );
}
