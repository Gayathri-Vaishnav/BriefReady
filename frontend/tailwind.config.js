/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#111827',
        crimson: {
          DEFAULT: '#E11D48',
          dark: '#BE123C',
          light: '#FFF1F2',
          border: '#FECDD3',
        },
        editorial: {
          bg: '#FAF9F7',
          surface: '#FFFFFF',
          muted: '#F3F1ED',
          border: '#E5E2DC',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'Cambria', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
