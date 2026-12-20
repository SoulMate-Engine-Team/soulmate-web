import { useEffect, useRef, useState } from 'react';
import { useAchievements } from '../../context/AchievementsContext';

// A tiny simulation of Soul-Mate's hot-reload workflow: edit a value in "Program.cs"
// and the running "game window" picks it up without restarting.
// Hex strings, as they would be passed to ColorTranslator.FromHtml in C#
const COLORS = ['#FF3B30', '#4C8DFF', '#FFB000', '#F28CC4', '#1FD6FF'];

const SKYLINE = [2, 3, 3, 5, 2, 1, 4, 6, 6, 3, 2, 2, 5, 3, 1, 2, 4, 7, 7, 4, 2, 3, 3, 1, 2, 5, 5, 3, 2, 4, 2, 1];
const STARS = [[40, 30], [130, 60], [210, 22], [330, 48], [410, 18], [500, 66], [580, 34], [270, 90], [620, 80]];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const editable = 'border-b-2 border-channel bg-channel/10 px-1 text-ink focus:bg-channel/20 focus:outline-none';

function CodeInput({ value, onChange, width, label, min, max }) {
  return (
    <input
      type="number"
      aria-label={label}
      value={value}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value)}
      className={`${editable} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
      style={{ width }}
    />
  );
}

export default function HotReloadHero() {
  const [speed, setSpeed] = useState('240');
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState('32');
  const [touched, setTouched] = useState(false);
  const [flash, setFlash] = useState(false);
  const canvas = useRef(null);
  const live = useRef({ speed: 240, color: COLORS[0], size: 32 });
  const { unlock } = useAchievements();

  // "Hot reload": push edited values into the running loop
  useEffect(() => {
    const s = Math.min(Math.max(Number(speed) || 0, 0), 2000);
    const z = Math.min(Math.max(Number(size) || 4, 4), 80);
    live.current = { speed: s, color, size: z };
    if (!touched) return undefined;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speed, color, size]);

  // The game loop: sunken screen, dot grid, ink skyline, PCB-pad ground, the player in the chosen colour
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
      ctx.fillStyle = '#070708';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#2c2c31';
      for (let gx = 8; gx < w; gx += 16) for (let gy = 8; gy < h - 40; gy += 16) ctx.fillRect(gx, gy, 1, 1);
      // skyline: hairline outlines with lit windows
      ctx.strokeStyle = '#6a6a71';
      ctx.lineWidth = 1;
      for (let i = 0; i < SKYLINE.length; i++) {
        const bh = SKYLINE[i] * 20;
        ctx.fillStyle = '#131315';
        ctx.fillRect(i * 20, h - 40 - bh, 18, bh);
        ctx.strokeRect(i * 20 + 0.5, h - 40 - bh + 0.5, 17, bh);
        if (SKYLINE[i] > 4) {
          ctx.fillStyle = '#85847e';
          ctx.fillRect(i * 20 + 7, h - 40 - bh + 8, 4, 4);
        }
      }
      ctx.fillStyle = '#ecebe4';
      STARS.forEach(([sx, sy]) => ctx.fillRect(sx, sy, 2, 2));
      // ground: PCB pads
      ctx.fillStyle = '#2c2c31';
      for (let gx = 2; gx < w; gx += 16) ctx.fillRect(gx, h - 38, 12, 12);
      ctx.fillStyle = '#1b1b1e';
      for (let gx = 10; gx < w; gx += 16) ctx.fillRect(gx, h - 22, 12, 12);
      // player sprite
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), h - 42 - z, z, z);
      ctx.fillStyle = '#070708';
      ctx.fillRect(Math.round(x) + (dir > 0 ? z * 0.6 : z * 0.2), h - 42 - z + z * 0.25, Math.max(2, z * 0.18), Math.max(2, z * 0.18));
      frame = requestAnimationFrame(draw);
    };
    // Performance budget: only animate while the canvas is on screen and the tab is visible
    let visible = true;
    const run = () => {
      if (!frame && visible && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };
    const halt = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) run();
      else halt();
    });
    io.observe(el);
    const vis = () => (document.hidden ? halt() : run());
    document.addEventListener('visibilitychange', vis);
    run();
    return () => {
      halt();
      io.disconnect();
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  const edit = (setter) => (v) => {
    setTouched(true);
    unlock('hotreload');
    setter(v);
  };

  const line = (n, content) => (
    <div className="flex">
      <span className="w-8 shrink-0 select-none pr-3 text-right text-ink-faint">{String(n).padStart(2, '0')}</span>
      <span className="whitespace-pre">{content}</span>
    </div>
  );
  const kw = (t) => <span className="text-channel">{t}</span>;
  const ty = (t) => <span className="text-ink">{t}</span>;
  const str = (t) => <span className="text-ink">{t}</span>;
  const cm = (t) => <span className="text-ink-faint">{t}</span>;

  // Mirrors the real API: EngineCore.Run(GameLogic, WindowOptions?) runs Start, then Update every frame, then Terminate
  const code = [
    <>{kw('using')} System.Diagnostics;</>,
    <>{kw('using')} System.Drawing;</>,
    <>{kw('using')} Silk.NET.Maths;</>,
    <>{kw('using')} Silk.NET.Windowing;</>,
    <>{kw('using')} SoulMate;</>,
    '',
    <>{kw('var')} options = {ty('WindowOptions')}.Default;</>,
    <>options.Size = {kw('new')} {ty('Vector2D')}&lt;{kw('int')}&gt;(640, 360);</>,
    <>options.Title = {str('"Demo"')};</>,
    <>{ty('EngineCore')}.Run({kw('new')} {ty('Demo')}(), options);</>,
    '',
    <>{kw('class')} {ty('Demo')} : {ty('GameLogic')}</>,
    '{',
    <>    {kw('float')} speed = <CodeInput label="Sprite speed" value={speed} onChange={edit(setSpeed)} width="4.6ch" min={0} max={2000} />;  {cm('// try 900')}</>,
    <>    {kw('int')} size = <CodeInput label="Sprite size" value={size} onChange={edit(setSize)} width="3.6ch" min={4} max={80} />;</>,
    <>    {ty('Color')} color = {ty('ColorTranslator')}.FromHtml({str('"')}<select aria-label="Sprite colour" value={color} onChange={(e) => edit(setColor)(e.target.value)} className={`${editable} cursor-pointer`}>
      {COLORS.map((c) => <option key={c} value={c} className="bg-void">{c}</option>)}
    </select>{str('"')});</>,
    <>    {kw('float')} x;</>,
    <>    {kw('readonly')} {ty('Stopwatch')} clock = {ty('Stopwatch')}.StartNew();</>,
    '',
    <>    {kw('public override void')} Update()</>,
    '    {',
    <>        {kw('float')} dt = ({kw('float')})clock.Elapsed.TotalSeconds;</>,
    <>        clock.Restart();</>,
    <>        x += speed * dt;</>,
    '    }',
    '}'
  ];

  return (
    <div className="panel grid lg:grid-cols-[1.25fr_1fr]">
      {/* Editor */}
      <div className="min-w-0 border-b border-line-strong lg:border-b-0 lg:border-r">
        <div className="micro flex h-10 items-center gap-4 border-b border-line-strong px-4 text-ink-faint">
          <span className="flex h-full items-center text-ink shadow-[inset_0_-2px_0_rgb(var(--channel))]">Program.cs</span>
          <span>Demo.csproj</span>
          <span className="ml-auto">Fig. 01</span>
        </div>
        <div className="overflow-x-auto bg-sunken px-2 py-4 font-mono text-[13px] leading-6 text-ink-muted">
          {code.map((c, i) => <div key={i}>{line(i + 1, c)}</div>)}
        </div>
      </div>

      {/* Running game window */}
      <div className="flex flex-col">
        <div className="micro flex h-10 items-center gap-2 border-b border-line-strong px-4 text-ink-faint">
          <span className="text-ink">Demo.exe</span>
          <span>· 640×360</span>
          <span className={`ml-auto flex items-center gap-2 ${flash ? 'text-channel' : touched ? 'text-ink' : 'text-ink-muted'}`} aria-live="polite">
            <span className={`h-2 w-2 rounded-full ${touched ? 'bg-channel' : 'bg-oxide'}`} aria-hidden="true" />
            {touched ? 'Hot reload · OK · no restart' : 'Live'}
          </span>
        </div>
        <div className="flex flex-1 items-center bg-sunken p-4">
          <canvas ref={canvas} width={640} height={360} className="block h-auto w-full border border-line-strong [image-rendering:pixelated]" aria-label="Running game preview" />
        </div>
      </div>
    </div>
  );
}
