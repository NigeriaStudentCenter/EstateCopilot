/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        leaf: { 50: '#eef7ee', 100: '#d6ecd6', 500: '#2e7d32', 600: '#256628', 700: '#1c4f1f' },
        yolk: { 50: '#fff6e0', 100: '#ffe7ad', 500: '#d97706', 700: '#92400e' },
        alarm: { 50: '#fdecec', 100: '#f9c9c9', 600: '#c62828', 700: '#9b1c1c' },
      },
      fontFamily: { sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
};
