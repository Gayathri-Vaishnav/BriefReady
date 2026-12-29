/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#262066',
          dark: '#1E1B4B',
          deep: '#17143A',
        },
        brand: {
          DEFAULT: '#4338CA',
          hover: '#3730A3',
          soft: '#EEF2FF',
          border: '#C7D2FE',
          muted: '#6366F1',
        },
        surface: {
          bg: '#FAFBFD',
          card: '#FFFFFF',
          muted: '#F1F5F9',
          border: '#E2E8F0',
          strong: '#CBD5E1',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px -6px rgba(30, 27, 75, 0.06)',
        elevated: '0 4px 12px rgba(15, 23, 42, 0.06), 0 18px 36px -14px rgba(38, 32, 102, 0.12)',
      },
    },
  },
  plugins: [],
};
