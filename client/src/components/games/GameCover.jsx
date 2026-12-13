import { assetUrl } from '../../services/api';

// Each game without a screenshot gets its own pixel-grid cover, generated from its title
const PALETTES = [
  ['#AE9EFF', '#7A66E8', '#2C3152'],
  ['#F5B94A', '#E39E24', '#3C2F2A'],
  ['#6FD3A6', '#3FA57A', '#1F3A3A'],
  ['#F2777A', '#C9545A', '#3A2433'],
  ['#7FB8FF', '#4F86D6', '#1F2A48']
];

function hash(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

function PixelArt({ seed, paletteIndex }) {
  const cols = 16;
  const rows = 9;
  const [a, b, c] = PALETTES[paletteIndex % PALETTES.length];
  let s = seed;
  const next = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cells = [];
  // a skyline/terrain silhouette: each column has a height, cells above it are sparse "stars"
  for (let x = 0; x < cols; x++) {
    const height = 2 + Math.floor(next() * 5);
    for (let y = 0; y < rows; y++) {
      const fromBottom = rows - y;
      if (fromBottom <= height) cells.push({ x, y, fill: fromBottom === height ? a : next() < 0.35 ? b : c });
      else if (next() < 0.06) cells.push({ x, y, fill: a, star: true });
    }
  }
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <rect width={cols} height={rows} fill="#191D35" />
      {cells.map((cell, i) => (
        <rect key={i} x={cell.x + (cell.star ? 0.35 : 0.04)} y={cell.y + (cell.star ? 0.35 : 0.04)}
          width={cell.star ? 0.3 : 0.92} height={cell.star ? 0.3 : 0.92} rx={0.08} fill={cell.fill} />
      ))}
    </svg>
  );
}

export default function GameCover({ game, className = '' }) {
  const url = assetUrl(game.coverUrl);
  return (
    <div className={`relative aspect-[16/9] overflow-hidden bg-ink-800 ${className}`}>
      {url ? (
        <img src={url} alt={`${game.title} screenshot`} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        // Colour follows the id so neighbouring games differ; the shape follows the title
        <PixelArt seed={hash(game.title)} paletteIndex={game.id ?? hash(game.title)} />
      )}
    </div>
  );
}
