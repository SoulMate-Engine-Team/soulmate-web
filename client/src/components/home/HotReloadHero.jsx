import { useEffect, useRef, useState } from 'react';

// A tiny simulation of Soul-Mate's hot-reload workflow: edit a value in "Program.cs"
// and the running "game window" picks it up without restarting.
const COLORS = {
  Lilac: '#AE9EFF',
  Amber: '#F5B94A',
  Mint: '#6FD3A6',
  Coral: '#F2777A'
};

const SKYLINE = [2, 3, 3, 5, 2, 1, 4, 6, 6, 3, 2, 2, 5, 3, 1, 2, 4, 7, 7, 4, 2, 3, 3, 1, 2, 5, 5, 3, 2, 4, 2, 1];
const STARS = [[40, 30], [130, 60], [210, 22], [330, 48], [410, 18], [500, 66], [580, 34], [270, 90], [620, 80]];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function CodeInput({ value, onChange, width, label, min, max }) {
  return (
    <input
      type="number"
      aria-label={label}
      value={value}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value)}
      className="rounded border border-amber-400/40 bg-amber-400/10 px-1 text-amber-300 [appearance:textfield] focus:border-amber-400 focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
      style={{ width }}
    />
  );
}

export default function HotReloadHero() {
  const [speed, setSpeed] = useState('240');
  const [color, setColor] = useState('Lilac');
  const [size, setSize] = useState('32');
  const [touched, setTouched] = useState(false);
  const [flash, setFlash] = useState(false);
  const canvas = useRef(null);
  const live = useRef({ speed: 240, color: COLORS.Lilac, size: 32 });

  // "Hot reload": push edited values into the running loop
  useEffect(() => {
    const s = Math.min(Math.max(Number(speed) || 0, 0), 2000);
    const z = Math.min(Math.max(Number(size) || 4, 4), 80);
    live.current = { speed: s, color: COLORS[color], size: z };
    if (!touched) return undefined;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speed, color, size]);

  // The game loop
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    const reduced = prefersReducedMotion();
    let x = 40;
    let dir = 1;
    let last = performance.now();
    let frame;

    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const { speed: v, color: c, size: z } = live.current;
      const w = el.width;
      const h = el.height;
      if (!reduced) {
        x += dir * v * dt;
        if (x > w - z - 16) { x = w - z - 16; dir = -1; }
        if (x < 16) { x = 16; dir = 1; }
      }
      ctx.fillStyle = '#0E1020';
      ctx.fillRect(0, 0, w, h);
      // distant skyline and stars (fixed pattern)
      for (let i = 0; i < SKYLINE.length; i++) {
        const bh = SKYLINE[i] * 20;
        ctx.fillStyle = '#171A31';
        ctx.fillRect(i * 20, h - 40 - bh, 18, bh);
        if (SKYLINE[i] > 4) {
          ctx.fillStyle = '#2C3152';
          ctx.fillRect(i * 20 + 6, h - 40 - bh + 8, 4, 4);
        }
      }
      ctx.fillStyle = '#3C4370';
      STARS.forEach(([sx, sy]) => ctx.fillRect(sx, sy, 3, 3));
      // ground grid
      ctx.fillStyle = '#1F2440';
      for (let gx = 0; gx < w; gx += 20) ctx.fillRect(gx, h - 40, 18, 18);
      ctx.fillStyle = '#2C3152';
      for (let gx = 10; gx < w; gx += 20) ctx.fillRect(gx, h - 20, 18, 18);
      // player sprite
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), h - 42 - z, z, z);
      ctx.fillStyle = '#0E1020';
      ctx.fillRect(Math.round(x) + (dir > 0 ? z * 0.6 : z * 0.2), h - 42 - z + z * 0.25, Math.max(2, z * 0.18), Math.max(2, z * 0.18));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  const edit = (setter) => (v) => {
    setTouched(true);
    setter(v);
  };

  const line = (n, content) => (
    <div className="flex">
      <span className="w-8 shrink-0 select-none pr-3 text-right text-paper-faint/60">{n}</span>
      <span className="whitespace-pre">{content}</span>
    </div>
  );
  const kw = (t) => <span className="text-lilac-400">{t}</span>;
  const str = (t) => <span className="text-mint">{t}</span>;
  const cm = (t) => <span className="italic text-paper-faint">{t}</span>;

  return (
    <div className="grid overflow-hidden rounded-2xl border border-ink-700 bg-ink-950 shadow-2xl shadow-ink-950/80 lg:grid-cols-[1.15fr_1fr]">
      {/* Editor */}
      <div className="border-b border-ink-700 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 border-b border-ink-700 px-4 py-2 text-xs text-paper-muted">
          <span className="rounded-t border-b-2 border-lilac-400 pb-1 font-mono text-paper">Program.cs</span>
          <span className="font-mono">MyGame.csproj</span>
        </div>
        <div className="overflow-x-auto px-2 py-4 font-mono text-[13px] leading-7 text-paper">
          {line(1, <>{kw('var')} engine = {kw('new')} EngineCore();</>)}
          {line(2, <>engine.RegisterModule({kw('new')} WindowManager(640, 360, {str('"Demo"')}));</>)}
          {line(3, <>engine.RegisterModule({kw('new')} RendererModule());</>)}
          {line(4, '')}
          {line(5, <>{kw('float')} speed = <CodeInput label="Sprite speed" value={speed} onChange={edit(setSpeed)} width="4.2ch" min={0} max={2000} />;  {cm('// try 900')}</>)}
          {line(6, <>{kw('int')} size = <CodeInput label="Sprite size" value={size} onChange={edit(setSize)} width="3.2ch" min={4} max={80} />;</>)}
          {line(7, <>{kw('var')} color = Palette.<select aria-label="Sprite colour" value={color} onChange={(e) => edit(setColor)(e.target.value)}
            className="rounded border border-amber-400/40 bg-amber-400/10 px-0.5 text-amber-300 focus:border-amber-400 focus:outline-none">
            {Object.keys(COLORS).map((c) => <option key={c} value={c} className="bg-ink-900">{c}</option>)}
          </select>;</>)}
          {line(8, '')}
          {line(9, <>engine.OnUpdate += dt =&gt; player.X += speed * dt;</>)}
          {line(10, <>engine.Run();</>)}
        </div>
      </div>

      {/* Running game window */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2 border-b border-ink-700 px-4 py-2 text-xs text-paper-muted">
          <span className="h-2.5 w-2.5 rounded-full bg-coral/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-mint/70" />
          <span className="ml-2">Demo</span>
          <span
            className={`ml-auto rounded-full px-2 py-0.5 transition-colors duration-500 ${
              flash ? 'bg-mint/20 text-mint' : 'text-paper-faint'
            }`}
            aria-live="polite"
          >
            {touched ? 'Hot reload applied, no restart' : 'Running'}
          </span>
        </div>
        <canvas ref={canvas} width={640} height={300} className="h-full min-h-[200px] w-full bg-ink-950" aria-label="Running game preview" />
      </div>
    </div>
  );
}
