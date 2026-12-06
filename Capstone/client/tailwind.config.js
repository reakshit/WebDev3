/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        tea: '#dde8b9',
        wheat: '#e8d2ae',
        sand: '#d7b29d',
        roseaccent: '#cb8589',
        taupe: '#796465',
        espresso: '#2b2223',
        night: '#1e1718',
        cream: '#fbf9f5',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
