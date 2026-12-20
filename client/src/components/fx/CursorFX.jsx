import { useEffect, useRef } from 'react';

// Achievement rewards: a short pixel trail and click sparks. Opt-in, off in calm mode.
// Budget: at most 24 trail pixels and 120 sparks; the loop stops when nothing is alive.
const MAX_TRAIL = 24;
const MAX_SPARKS = 120;

const channelColor = () => {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--channel').trim() || '255 59 48';
  return `rgb(${v.split(/\s+/).join(',')})`;
};

export default function CursorFX({ trail, burst }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const dots = [];
    const sparks = [];
    let frame = 0;
    let last = performance.now();
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const color = channelColor();
      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        d.life -= dt;
        if (d.life <= 0) { dots.splice(i, 1); continue; }
        ctx.globalAlpha = d.life / 0.3;
        ctx.fillStyle = color;
        const s = 2 + Math.round((d.life / 0.3) * 3);
        ctx.fillRect(Math.round(d.x - s / 2), Math.round(d.y - s / 2), s, s);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life -= dt;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        p.vy += 900 * dt; // gravity
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.min(1, p.life / 0.3);
        ctx.fillStyle = p.ink ? '#ecebe4' : color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 3);
      }
      ctx.globalAlpha = 1;
      frame = dots.length || sparks.length ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    };

    const move = (e) => {
      if (!trail || !finePointer) return;
      dots.push({ x: e.clientX, y: e.clientY, life: 0.3 });
      if (dots.length > MAX_TRAIL) dots.shift();
      wake();
    };
    const down = (e) => {
      if (!burst) return;
      for (let i = 0; i < 14 && sparks.length < MAX_SPARKS; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 120 + Math.random() * 220;
        sparks.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, life: 0.5 + Math.random() * 0.3, ink: i % 3 === 0 });
      }
      wake();
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
    };
  }, [trail, burst]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[900] h-screen w-screen" />;
}
