// Square pixel identicon (5x5, mirrored) generated from the username, so each developer is recognisable.
// Drawn in ink on the sunken ground; no colour, so it never competes with the page channel.
function hash(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export default function Avatar({ user, size = 32 }) {
  const seed = hash(user?.username || user?.displayName || '?');
  const cells = [];
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      if ((seed >>> (y * 3 + x)) & 1) {
        cells.push([x, y]);
        if (x < 2) cells.push([4 - x, y]);
      }
    }
  }
  return (
    <span aria-hidden="true" className="inline-block shrink-0 border border-line-strong bg-sunken" style={{ width: size, height: size }}>
      <svg viewBox="-1 -1 7 7" className="block h-full w-full" shapeRendering="crispEdges">
        {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#ecebe4" />)}
      </svg>
    </span>
  );
}
