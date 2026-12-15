export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const formatNumber = (n) => new Intl.NumberFormat('en', { notation: n >= 10000 ? 'compact' : 'standard' }).format(n || 0);

// Difficulty is shown as level pips (1-3) plus the word, never by colour alone
export const DIFFICULTIES = [
  { value: 'beginner', label: 'Beginner', level: 1 },
  { value: 'intermediate', label: 'Intermediate', level: 2 },
  { value: 'advanced', label: 'Advanced', level: 3 }
];

export const difficultyOf = (value) => DIFFICULTIES.find((d) => d.value === value) || DIFFICULTIES[0];

// Moderation status colours are semantic (they stay the same on every page) and always come with the word
export const STATUS_STYLES = {
  pending: 'border-hazard text-hazard',
  approved: 'border-oxide text-oxide',
  featured: 'border-trace text-trace',
  rejected: 'border-signal text-signal'
};

// Zero-padded counters for ranks, levels and step numbers (01, 02 …)
export const pad = (n, width = 2) => String(n).padStart(width, '0');

// Turns a YouTube/Vimeo link into an embeddable URL, or null if unsupported
export function embedUrl(url) {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

// Splits markdown into steps at each "## " heading, for the step-by-step tutorial reader
export function splitSteps(markdown) {
  const parts = markdown.split(/^(?=## )/m);
  const intro = parts[0].startsWith('## ') ? '' : parts.shift();
  return {
    intro: intro.trim(),
    steps: parts.map((p) => {
      const [first, ...rest] = p.split('\n');
      return { title: first.replace(/^##\s+/, '').trim(), body: rest.join('\n').trim() };
    })
  };
}
