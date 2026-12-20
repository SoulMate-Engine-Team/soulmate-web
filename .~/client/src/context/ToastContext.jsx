import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(() => {});

// Toasts read like system log lines: a status word (OK / FAIL) and the message
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'achievement' ? 5000 : 3500);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-[200] flex w-[min(400px,calc(100vw-32px))] flex-col gap-2" role="status" aria-live="polite">
        {toasts.map((t) => {
          const err = t.type === 'error';
          const ach = t.type === 'achievement';
          return (
            <div key={t.id} className={`grid min-h-12 grid-cols-[8px_auto_1fr] items-center gap-3 border bg-surface pr-4 ${err ? 'border-signal' : ach ? 'border-channel shadow-bloom' : 'border-line-strong'}`}>
              <span className={`self-stretch ${err ? 'signal-stripes' : 'bg-channel'}`} aria-hidden="true" />
              <span className={`pixel text-px-sm ${err ? 'text-signal' : 'text-channel'}`}>{err ? 'Fail' : ach ? 'New' : 'OK'}</span>
              <span className="log py-3 text-ink">{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
