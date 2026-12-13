import typography from '@tailwindcss/typography';
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Ink: blue-black base, never pure grey
        ink: {
          950: '#0E1020',
          900: '#14172B',
          850: '#191D35',
          800: '#1F2440',
          700: '#2C3152',
          600: '#3C4370',
          500: '#5A6194'
        },
        paper: { DEFAULT: '#E9E7F2', muted: '#A3A6C2', faint: '#6F7395' },
        // Lilac: the one accent (links, primary actions, focus)
        lilac: { 200: '#DDD5FF', 300: '#C9BEFF', 400: '#AE9EFF', 500: '#9583FA', 600: '#7A66E8' },
        // Amber: ratings, downloads, anything you can count
        amber: { 300: '#FBD38A', 400: '#F5B94A', 500: '#E39E24' },
        mint: '#6FD3A6',
        coral: '#F2777A'
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', '"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace']
      },
      maxWidth: { prose: '68ch' },
      typography: {
        DEFAULT: {
          css: {
            // Tutorial notes use blockquotes; show them as plain callouts, not literary quotes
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
