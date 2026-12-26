/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#101D2E',
          soft: '#182940',
          deep: '#0A1420',
          line: '#24364E',
        },
        stadium: {
          DEFAULT: '#087F5B',
          deep: '#066447',
          soft: '#E6F4EF',
        },
        gold: {
          DEFAULT: '#F4B942',
          deep: '#C98A14',
          soft: '#FEF7E6',
        },
        electric: {
          DEFAULT: '#2563EB',
          soft: '#EFF6FF',
        },
        canvas: '#F5F7FA',
        surface: '#FFFFFF',
        pitch: {
          DEFAULT: '#087F5B',
          deep: '#101D2E',
          soft: '#E6F4EF',
        },
        ink: {
          DEFAULT: '#0F1D2E',
          muted: '#5B6B7F',
        },
        line: '#E2E8F0',
        live: '#DC3545',
        amber: {
          accent: '#F4B942',
        },
        win: '#087F5B',
        danger: '#DC3545',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Barlow Condensed"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 29, 46, 0.04), 0 4px 12px rgba(16, 29, 46, 0.03)',
        broadcast: '0 12px 32px rgba(10, 20, 32, 0.22)',
      },
    },
  },
  plugins: [],
};
