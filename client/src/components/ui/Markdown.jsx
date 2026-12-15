import { lazy, Suspense } from 'react';

// The markdown + syntax-highlighting libraries are large, so they load only when a page shows markdown
const MarkdownRenderer = lazy(() => import('./MarkdownRenderer'));

export default function Markdown(props) {
  return (
    <Suspense fallback={<div className="skeleton h-24" />}>
      <MarkdownRenderer {...props} />
    </Suspense>
  );
}
