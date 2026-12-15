import { useRef, useState } from 'react';
import { Bold, Code2, Heading2, Italic, Link2, List, SquareCode } from 'lucide-react';
import Markdown from '../ui/Markdown';

// Toolbar actions wrap the current selection in markdown syntax
const ACTIONS = [
  { icon: Heading2, label: 'New step (heading)', before: '\n## ', after: '\n', placeholder: 'Step title' },
  { icon: Bold, label: 'Bold', before: '**', after: '**', placeholder: 'bold text' },
  { icon: Italic, label: 'Italic', before: '_', after: '_', placeholder: 'italic text' },
  { icon: Code2, label: 'Inline code', before: '`', after: '`', placeholder: 'code' },
  { icon: SquareCode, label: 'C# code block', before: '\n```csharp\n', after: '\n```\n', placeholder: '// your code' },
  { icon: List, label: 'Bulleted list', before: '\n- ', after: '', placeholder: 'item' },
  { icon: Link2, label: 'Link', before: '[', after: '](https://)', placeholder: 'link text' }
];

export default function MarkdownEditor({ value, onChange, id }) {
  const ref = useRef(null);
  const [mode, setMode] = useState('split'); // write | preview | split

  const apply = ({ before, after, placeholder }) => {
    const el = ref.current;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + selected + after + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  };

  const modeBtn = (m, label) => (
    <button type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
      className={`micro h-7 px-3 font-semibold ${mode === m ? 'bg-raised text-ink shadow-[inset_0_-2px_0_rgb(var(--channel))]' : 'text-ink-faint hover:text-ink'}`}>
      {label}
    </button>
  );

  const lines = value.split('\n').length;

  return (
    <div className="panel bg-sunken">
      <div className="flex flex-wrap items-center gap-1 border-b border-line-strong px-2 py-1.5">
        {ACTIONS.map((a) => (
          <button key={a.label} type="button" title={a.label} aria-label={a.label} onClick={() => apply(a)}
            className="grid h-8 w-8 place-items-center text-ink-muted hover:bg-raised hover:text-ink disabled:opacity-[0.38]" disabled={mode === 'preview'}>
            <a.icon size={16} />
          </button>
        ))}
        <div className="ml-auto inline-grid grid-cols-3 border border-line-strong">
          {modeBtn('write', 'Write')}
          {modeBtn('split', 'Split')}
          {modeBtn('preview', 'Preview')}
        </div>
      </div>
      <div className={`grid ${mode === 'split' ? 'md:grid-cols-2' : ''}`}>
        {mode !== 'preview' && (
          <textarea
            id={id}
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            spellCheck="true"
            className="min-h-[28rem] w-full resize-y bg-transparent p-4 font-mono text-[14px] leading-6 text-ink placeholder:text-ink-faint focus:outline-none"
            placeholder={'Start with a short intro, then add a "## " heading for each step.'}
          />
        )}
        {mode !== 'write' && (
          <div className={`min-h-[28rem] overflow-auto bg-void p-4 ${mode === 'split' ? 'border-t border-line-strong md:border-l md:border-t-0' : ''}`}>
            {value.trim() ? <Markdown>{value}</Markdown> : <p className="log text-ink-faint">The preview appears here</p>}
          </div>
        )}
      </div>
      <p className="micro flex justify-between border-t border-line-strong px-4 py-2 text-ink-faint">
        <span>Markdown · C# highlighting</span>
        <span className="tabular-nums">{String(lines).padStart(3, '0')} lines · {value.length} chars</span>
      </p>
    </div>
  );
}
