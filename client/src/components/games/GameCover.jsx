import { useId, useState } from 'react';
import { assetUrl } from '../../services/api';

// Games without a screenshot get a generated cover: a skyline of PCB pads in the games channel and ink,
// on the sunken screen with a dot grid. The shape follows the title, so each game looks different.
function hash(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

function PixelArt({ seed }) {
  const dots = useId();
  const cols = 16;
  const rows = 9;
  let s = seed;
  const next = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cells = [];
  for (let x = 0; x < cols; x++) {
    const height = 2 + Math.floor(next() * 5);
    for (let y = 0; y < rows; y++) {
      const fromBottom = rows - y;
      if (fromBottom === height) cells.push({ x, y, cls: 'fill-channel' });
      else if (fromBottom < height) cells.push({ x, y, cls: 'fill-line' });
      else if (next() < 0.05) cells.push({ x, y, cls: 'fill-ink', star: true });
    }
  }
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <pattern id={dots} width="1" height="1" patternUnits="userSpaceOnUse">
          <rect x="0.47" y="0.47" width="0.06" height="0.06" className="fill-line" />
        </pattern>
      </defs>
      <rect width={cols} height={rows} className="fill-sunken" />
      <rect width={cols} height={rows} fill={`url(#${dots})`} />
      {cells.map((c, i) => (
        <rect key={i} x={c.x + (c.star ? 0.4 : 0.125)} y={c.y + (c.star ? 0.4 : 0.125)}
          width={c.star ? 0.2 : 0.75} height={c.star ? 0.2 : 0.75} className={c.cls} />
      ))}
    </svg>
  );
}

// Official demos can have a card image without any setup: put it in client/public/covers/ and name it
// after the game, lower case with dashes (Clicker Game -> clicker-game.png).
const slug = (title) => title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function GameCover({ game, className = '' }) {
  const [missing, setMissing] = useState(false);
  const fileUrl = game.isOfficial && !missing ? `/covers/${slug(game.title)}.png` : null;
  const url = assetUrl(game.coverUrl) || fileUrl;
  return (
    <div className={`relative aspect-[16/9] overflow-hidden bg-sunken ${className}`} data-channel="games">
      {url ? (
        <img src={url} alt={`${game.title} screenshot`} className="h-full w-full object-cover" loading="lazy" onError={() => setMissing(true)} />
      ) : (
        <PixelArt seed={hash(game.title)} />
      )}
    </div>
  );
}
