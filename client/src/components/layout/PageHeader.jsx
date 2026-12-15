// Section opener: micro eyebrow, lowercase grotesk headline, muted intro, actions on the right
export default function PageHeader({ title, eyebrow, children, actions }) {
  return (
    <div className="flex flex-col gap-6 border-b border-line-strong pb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="label mb-4 flex items-center gap-2">
            <span className="h-2 w-2 bg-channel" aria-hidden="true" /> {eyebrow}
          </p>
        )}
        <h1 className="headline text-headline-md sm:text-headline-lg">{title}</h1>
        {children && <p className="mt-4 max-w-prose text-ink-muted">{children}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
  );
}
