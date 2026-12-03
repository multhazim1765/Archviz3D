/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: {
          950: '#0d1117',
          900: '#131922',
          850: '#171e28',
          800: '#1f2733',
          700: '#2d3748',
        },
        amberwarm: {
          400: '#f5c565',
          500: '#f2b84b',
          600: '#d99b2c',
        },
      },
    },
  },
  plugins: [],
};
