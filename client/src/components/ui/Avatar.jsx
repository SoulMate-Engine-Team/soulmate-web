// Initials avatar with a colour picked from the username, so each developer is recognisable
const HUES = ['#AE9EFF', '#F5B94A', '#6FD3A6', '#F2777A', '#7FB8FF', '#E9A6E8'];

export default function Avatar({ user, size = 36 }) {
  const name = user?.displayName || user?.username || '?';
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  let h = 0;
  for (const ch of user?.username || name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const color = HUES[h % HUES.length];
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold text-ink-950"
      style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  );
}
