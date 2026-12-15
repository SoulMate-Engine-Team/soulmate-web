import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

// Renders user-written markdown. Raw HTML is not rendered (react-markdown escapes it), so it is safe from XSS.
const PROSE = [
  'prose prose-invert max-w-prose font-mono text-body',
  'prose-p:text-ink-muted prose-li:text-ink-muted prose-strong:text-ink prose-li:marker:text-channel',
  'prose-headings:font-display prose-headings:font-extrabold prose-headings:text-ink',
  'prose-a:text-channel prose-a:underline-offset-4',
  'prose-code:font-mono prose-code:font-medium prose-code:text-channel prose-code:before:content-none prose-code:after:content-none',
  'prose-pre:rounded-none prose-pre:border prose-pre:border-line-strong prose-pre:bg-sunken prose-pre:text-[13px] prose-pre:leading-5',
  'prose-blockquote:border-l-2 prose-blockquote:border-channel prose-blockquote:bg-surface prose-blockquote:py-1 prose-blockquote:font-normal prose-blockquote:text-ink-muted',
  'prose-hr:border-line-strong prose-th:font-semibold prose-th:uppercase prose-th:text-label prose-th:text-ink-faint prose-td:border-line',
  '[&_pre_code]:!font-normal [&_pre_code]:!text-ink-muted',
  'prose-img:border prose-img:border-line-strong'
].join(' ');

export default function MarkdownRenderer({ children, className = '' }) {
  return (
    <div className={`${PROSE} ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[[rehypeHighlight, { detect: true }]]}>
        {children || ''}
      </ReactMarkdown>
    </div>
  );
}
