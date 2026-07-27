/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      colors: {
        factory: {
          ink: '#162126',
          steel: '#31424a',
          panel: '#f4f7f7',
          line: '#d8e1e2',
          amber: '#c87b1a',
          safety: '#e2a42c',
          teal: '#12737a',
          green: '#3e7c59',
          red: '#b54735'
        }
      }
    }
  },
  plugins: []
};
