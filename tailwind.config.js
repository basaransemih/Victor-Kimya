/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        victor: {
          50: '#eef9ff',
          100: '#d8f1ff',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          900: '#0F2942',
        },
        flask: {
          500: '#14B8A6',
          600: '#0D9488',
        },
      },
    },
  },
  plugins: [],
};
