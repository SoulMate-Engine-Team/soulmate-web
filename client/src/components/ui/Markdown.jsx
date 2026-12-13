import { lazy, Suspense } from 'react';

// The markdown + syntax-highlighting libraries are large, so they load only when a page shows markdown
const MarkdownRenderer = lazy(() => import('./MarkdownRenderer'));

export default function Markdown(props) {
  return (
    <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-ink-850/60" />}>
      <MarkdownRenderer {...props} />
    </Suspense>
  );
}
