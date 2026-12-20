// The Soul-Mate mark: two pixel souls holding hands on a 16×16 grid.
// The left soul is ink; the right soul takes the page's channel colour, so the mark changes with each section.
// Draw it at multiples of 16px (16, 32, 48) to keep the pixels sharp.
const SOUL = [
  '.XXXX.',
  'XXXXXX',
  'X.XX.X',
  'XXXXXX',
  'XXXXXX',
  'XXXXXX',
  'XXXXXX',
  'X.XX.X'
];

const cells = (x0) => {
  const out = [];
  SOUL.forEach((row, y) => [...row].forEach((c, x) => c === 'X' && out.push([x0 + x, 4 + y])));
  return out;
};

export const LEFT = cells(1);
export const RIGHT = cells(9);
export const HANDS = [[7, 9], [8, 9]]; // left hand ink, right hand channel

export default function SoulMark({ size = 16, className = '', title }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g className="fill-ink">
        {LEFT.map(([x, y]) => <rect key={`l${x}-${y}`} x={x} y={y} width="1" height="1" />)}
        <rect x={HANDS[0][0]} y={HANDS[0][1]} width="1" height="1" />
      </g>
      <g className="fill-channel">
        {RIGHT.map(([x, y]) => <rect key={`r${x}-${y}`} x={x} y={y} width="1" height="1" />)}
        <rect x={HANDS[1][0]} y={HANDS[1][1]} width="1" height="1" />
      </g>
    </svg>
  );
}
