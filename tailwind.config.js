/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      fontFamily: {
        display: ['Rajdhani', 'sans-serif'],
        sans: ['Noto Sans SC', 'sans-serif'],
      },
      colors: {
        copper: '#c9a96e',
        'copper-light': '#d4b87e',
        rust: '#b8463b',
        'deep-blue': '#16213e',
        'deep-dark': '#0f0f1e',
        charcoal: '#1a1a2e',
        'warm-white': '#f0e6d3',
        muted: '#8a8a9a',
      },
    },
  },
  plugins: [],
};
