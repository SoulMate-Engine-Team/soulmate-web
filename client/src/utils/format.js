export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const formatNumber = (n) => new Intl.NumberFormat('en', { notation: n >= 10000 ? 'compact' : 'standard' }).format(n || 0);

export const DIFFICULTIES = [
  { value: 'beginner', label: 'Beginner', className: 'text-mint border-mint/30' },
  { value: 'intermediate', label: 'Intermediate', className: 'text-amber-400 border-amber-400/30' },
  { value: 'advanced', label: 'Advanced', className: 'text-coral border-coral/30' }
];

export const difficultyOf = (value) => DIFFICULTIES.find((d) => d.value === value) || DIFFICULTIES[0];

export const STATUS_STYLES = {
  pending: 'text-amber-400 border-amber-400/30 bg-amber-400/5',
  approved: 'text-mint border-mint/30 bg-mint/5',
  featured: 'text-lilac-300 border-lilac-400/40 bg-lilac-400/10',
  rejected: 'text-coral border-coral/30 bg-coral/5'
};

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
