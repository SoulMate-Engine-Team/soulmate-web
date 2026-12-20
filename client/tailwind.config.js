import typography from '@tailwindcss/typography';

// ARCADE OS tokens. Every colour, font and size below comes from the UI reference book.
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    // Square corners everywhere: only dots and the spec-tag pill are round
    borderRadius: { none: '0', DEFAULT: '0', pill: '999px', full: '9999px' },
    extend: {
      colors: {
        void: '#0b0b0c', // page ground
        surface: '#131315', // panels, cards
        raised: '#1b1b1e', // hover rows, open dialogs
        sunken: '#070708', // wells, inputs, progress tracks
        line: { DEFAULT: '#2c2c31', strong: '#6a6a71' }, // line = decoration only; strong = control edges
        ink: { DEFAULT: '#ecebe4', muted: '#a3a29b', faint: '#85847e' },
        signal: '#ff3b30', // system channel, errors, destructive
        trace: '#4c8dff',
        oxide: '#8fb8a0',
        amber: '#ffb000', // tutorials (amber-monitor phosphor)
        cyan: '#1fd6ff', // analytics
        phosphor: '#f28cc4',
        hazard: '#ff6a1f', // warnings
        plate: '#8a8a8a',
        'aberr-cyan': '#1fd6ff',
        // The active channel of the current screen (set by data-channel on <html>)
        channel: 'rgb(var(--channel) / <alpha-value>)'
      },
      fontFamily: {
        pixel: ['Silkscreen', '"Courier New"', 'monospace'],
        display: ['Archivo', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'Menlo', 'Consolas', 'monospace'],
        sans: ['"IBM Plex Mono"', 'ui-monospace', 'Menlo', 'Consolas', 'monospace']
      },
      fontSize: {
        micro: ['11px', { lineHeight: '12px', letterSpacing: '0.1em' }],
        label: ['12px', { lineHeight: '16px', letterSpacing: '0.08em' }],
        log: ['13px', { lineHeight: '20px', letterSpacing: '0.04em' }],
        'body-sm': ['13px', { lineHeight: '20px' }],
        body: ['15px', { lineHeight: '24px' }],
        data: ['14px', { lineHeight: '20px', letterSpacing: '0.02em' }],
        title: ['22px', { lineHeight: '24px', letterSpacing: '-0.01em' }],
        'title-sm': ['18px', { lineHeight: '20px', letterSpacing: '-0.005em' }],
        'headline-md': ['32px', { lineHeight: '32px', letterSpacing: '-0.02em' }],
        'headline-lg': ['48px', { lineHeight: '46px', letterSpacing: '-0.03em' }],
        'headline-xl': ['72px', { lineHeight: '66px', letterSpacing: '-0.035em' }],
        'px-sm': ['16px', { lineHeight: '16px' }],
        'px-md': ['32px', { lineHeight: '32px' }],
        'px-lg': ['48px', { lineHeight: '48px' }],
        'px-xl': ['64px', { lineHeight: '64px' }]
      },
      maxWidth: { prose: '64ch', container: '1280px' },
      boxShadow: {
        aberr: '-2px 0 0 #1fd6ff, 2px 0 0 #ff3b30',
        bloom: '0 0 0 1px rgb(var(--channel)), 0 0 24px rgb(var(--channel) / 0.35)',
        none: 'none'
      },
      transitionTimingFunction: { step: 'steps(4, end)', snap: 'cubic-bezier(0.2, 0, 0, 1)' },
      transitionDuration: { fast: '120ms', base: '200ms' },
      typography: {
        DEFAULT: {
          css: {
            blockquote: { fontStyle: 'normal', quotes: 'none' },
            'blockquote p:first-of-type::before': { content: 'none' },
            'blockquote p:last-of-type::after': { content: 'none' }
          }
        }
      }
    }
  },
  plugins: [typography]
};
