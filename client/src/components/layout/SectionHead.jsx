// Section heading: lowercase grotesk title on a hairline rule, optional micro note or link on the right
export default function SectionHead({ title, note, children, as: Tag = 'h2', id }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-4">
      <div className="min-w-0">
        <Tag id={id} className="headline text-headline-md">{title}</Tag>
        {note && <p className="mt-2 max-w-prose text-body-sm text-ink-muted">{note}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-3">{children}</div>}
    </div>
  );
}
