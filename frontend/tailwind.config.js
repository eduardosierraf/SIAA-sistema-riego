/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontSize: {
        '2xs': ['0.65rem', { lineHeight: '1rem' }],
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // ── Brand palette ────────────────────────────────────────────────────
        lime:  '#c3f73a',   // neon lime — active / highlight
        grape: '#6320ee',   // deep purple — primary, sidebar
        lav:   '#8075ff',   // medium lavender — accents, borders
        sage:  '#16a34a',   // green-600 — idle / healthy (proper contrast on white)

        // ── Surfaces ─────────────────────────────────────────────────────────
        canvas:   '#ffffff',
        sheet:    '#fafafa',
        surface:  '#fafafa',
        elevated: '#f4f4f5',
        border:   '#c4c4c8',
        line:     '#c4c4c8',

        // ── Text ─────────────────────────────────────────────────────────────
        ink:  '#09090b',
        ink2: '#3f3f46',
        ink3: '#52525b',
        hi:   '#09090b',
        mid:  '#3f3f46',
        lo:   '#52525b',

        // ── Semantic status ───────────────────────────────────────────────────
        ok:      '#16a34a',
        warn:    '#d97706',
        alt:     '#ea580c',
        crit:    '#dc2626',
        idle:    '#16a34a',
        caution: '#d97706',
        warning: '#ea580c',
        danger:  '#dc2626',
      },
      letterSpacing: {
        display: '-0.03em',
        heading: '-0.02em',
        label:   '0.06em',
      },
    },
  },
  plugins: [],
}
