/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#0D1117',
          soft: '#181C24',
          muted: '#232833',
        },
        crimson: {
          DEFAULT: '#E11D48',
          dark: '#BE123C',
          light: '#FFF1F2',
          soft: '#FFE4E6',
          border: '#FECDD3',
        },
        editorial: {
          bg: '#F6F5F2',
          surface: '#FFFFFF',
          muted: '#EFEDE8',
          border: '#E2DFD9',
          strong: '#CBC6BC',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'Cambria', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13, 17, 23, 0.04), 0 6px 20px -10px rgba(13, 17, 23, 0.08)',
        elevated: '0 2px 6px rgba(13, 17, 23, 0.06), 0 18px 40px -16px rgba(13, 17, 23, 0.16)',
        crimson: '0 6px 20px -6px rgba(225, 29, 72, 0.45)',
      },
    },
  },
  plugins: [],
};
