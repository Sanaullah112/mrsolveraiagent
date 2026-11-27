/** Colors taken from the MR SOLVER logo: deep navy, bright orange, gold crown, white. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 50: '#f3f6fb', 100: '#e3eaf6', 200: '#c3d2ea', 600: '#1f4a99', 700: '#173a7a', 800: '#102f66', 900: '#0a1f48' },
        brand: { 50: '#fff4ec', 100: '#fde4d0', 500: '#f26a1b', 600: '#d95a10', 700: '#b84a0b' },
        gold: { 400: '#f0bf4c', 500: '#e0a82e' }
      },
      fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] }
    }
  },
  plugins: []
};
