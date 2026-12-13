export default function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-xl border border-dashed border-ink-600 px-6 py-12 text-center">
      <p className="font-display text-lg text-paper">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-paper-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
