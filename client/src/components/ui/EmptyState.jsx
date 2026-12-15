// Empty list: a dashed terminal box on the dot grid. Title reads like a status line.
export default function EmptyState({ title, children, action }) {
  return (
    <div className="dotgrid border border-dashed border-line-strong px-6 py-12 text-center">
      <p className="log text-ink">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-md text-body-sm text-ink-muted">{children}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
