export default function PageHeader({ title, children, actions }) {
  return (
    <div className="flex flex-col gap-4 border-b border-ink-700/70 pb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {children && <p className="mt-2 max-w-2xl text-paper-muted">{children}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}
