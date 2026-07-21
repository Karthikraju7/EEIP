/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        graphite: {
          950: '#0A0D12',
          900: '#0F1319',
          850: '#131922',
          800: '#182130',
          700: '#232B36',
          600: '#3A4552',
          500: '#5B6572',
        },
        ink: {
          100: '#F2F5F8',
          200: '#E8EDF2',
          400: '#8B98A5',
          500: '#6B7684',
        },
        amber: {
          400: '#FFB870',
          500: '#FF9F43',
          600: '#E8842A',
        },
        cyan: {
          300: '#7DD8F5',
          400: '#38BDF8',
          500: '#1FA8E0',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'blueprint-grid':
          'linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px)',
      },
      backgroundSize: {
        grid: '32px 32px',
      },
    },
  },
  plugins: [],
}
