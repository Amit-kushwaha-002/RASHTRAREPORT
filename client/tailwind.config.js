/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#111111',
        crimson: {
          DEFAULT: '#C42026',
          dark: '#9E171C',
          light: '#E03B41',
        },
        paper: '#F7F7F5',
        slate: {
          DEFAULT: '#71717A',
        },
        gold: '#D4B578',
      },
      fontFamily: {
        brand: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        devanagari: ['"Noto Sans Devanagari"', '"Inter"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
