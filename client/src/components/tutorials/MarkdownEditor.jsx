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
      className={`rounded px-2.5 py-1 text-xs font-medium ${mode === m ? 'bg-ink-700 text-paper' : 'text-paper-muted hover:text-paper'}`}>
      {label}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-lg border border-ink-600 bg-ink-950">
      <div className="flex flex-wrap items-center gap-1 border-b border-ink-700 px-2 py-1.5">
        {ACTIONS.map((a) => (
          <button key={a.label} type="button" title={a.label} aria-label={a.label} onClick={() => apply(a)}
            className="rounded p-1.5 text-paper-muted hover:bg-ink-800 hover:text-paper" disabled={mode === 'preview'}>
            <a.icon size={16} />
          </button>
        ))}
        <div className="ml-auto flex gap-1">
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
            className="min-h-[28rem] w-full resize-y bg-transparent p-4 font-mono text-sm leading-6 text-paper focus:outline-none"
            placeholder={'Start with a short intro, then add a "## " heading for each step.'}
          />
        )}
        {mode !== 'write' && (
          <div className={`min-h-[28rem] overflow-auto p-4 ${mode === 'split' ? 'border-t border-ink-700 md:border-l md:border-t-0' : ''}`}>
            {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-sm text-paper-faint">The preview appears here.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
