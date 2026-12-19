/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}', './index.js'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#080B0A',
        surface: '#111714',
        card: '#151C18',
        accent: '#39F27A',
        'accent-soft': '#B5F7C9',
        body: '#A3ADA7',
        danger: '#FF4545',
        warn: '#FFB547',
      },
    },
  },
  plugins: [],
};
