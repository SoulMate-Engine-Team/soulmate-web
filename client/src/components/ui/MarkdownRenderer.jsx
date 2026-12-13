import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

// Renders user-written markdown. Raw HTML is not rendered (react-markdown escapes it), so it is safe from XSS.
export default function MarkdownRenderer({ children, className = '' }) {
  return (
    <div
      className={`prose prose-invert max-w-prose prose-headings:font-display prose-a:text-lilac-300 prose-code:font-mono prose-code:text-lilac-200 prose-code:before:content-none prose-code:after:content-none prose-pre:border prose-pre:border-ink-700 prose-pre:bg-ink-950 prose-blockquote:border-amber-400/60 prose-blockquote:text-paper-muted ${className}`}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[[rehypeHighlight, { detect: true }]]}>
        {children || ''}
      </ReactMarkdown>
    </div>
  );
}
