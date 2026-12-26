/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F7F6',
        surface: '#FFFFFF',
        pitch: {
          DEFAULT: '#176B52',
          deep: '#104B3C',
          soft: '#EBF3F0',
        },
        ink: {
          DEFAULT: '#172B27',
          muted: '#64748B',
        },
        line: '#E2E8E5',
        live: '#DC4545',
        amber: {
          accent: '#D69E35',
        },
        win: '#16805D',
        danger: '#C83E42',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
