import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#FDFBF7',
          100: '#FAF6EE',
          200: '#F3ECE0',
        },
        navy: {
          700: '#1E2D4A',
          800: '#152238',
          900: '#0E1726',
          950: '#09101C',
        },
        lavender: {
          100: '#EFEBF7',
          200: '#DED6EE',
          400: '#9B89C2',
          500: '#7D68AE',
          600: '#645094',
        },
        beige: {
          100: '#F5EFE6',
          200: '#E8DEC8',
          300: '#D8C8A8',
        },
        charcoal: {
          500: '#5C616B',
          600: '#434852',
          700: '#2D3139',
          800: '#1F2329',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Merriweather', 'Georgia', 'serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(14, 23, 38, 0.06)',
        card: '0 4px 24px -4px rgba(14, 23, 38, 0.08)',
      },
    },
  },
  plugins: [],
} satisfies Config;
