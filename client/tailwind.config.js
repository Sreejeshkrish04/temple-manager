/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        midnight: '#121421',
        'midnight-light': '#1E2235',
        saffron: {
          DEFAULT: '#D97706',
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
        'vermilion': {
          DEFAULT: '#EF4444', 
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          300: '#FCA5A5',
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',
          700: '#B91C1C',
          800: '#991B1B',
          900: '#7F1D1D',
        },
        'cream': {
          DEFAULT: '#F8FAFC',
        },
        'warm-gray': {
          800: '#1F2937', 
          900: '#111827', 
        },
        neon: {
          cyan: '#00F0FF',
          green: '#00FF94',
          pink: '#FF2E93',
          purple: '#BD00FF',
          blue: '#2E5CFF'
        },
        'glass': {
          border: 'rgba(255, 255, 255, 0.1)',
          surface: 'rgba(255, 255, 255, 0.05)',
        }
      },
      fontFamily: {
        heading: ['"Lora"', 'serif'],
        sans: ['"Inter"', 'sans-serif'],
      },
      boxShadow: {
          'glow-cyan': '0 0 10px rgba(0, 240, 255, 0.5)',
          'glow-green': '0 0 10px rgba(0, 255, 148, 0.3)',
          'glow-pink': '0 0 10px rgba(255, 46, 147, 0.3)',
          'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
          '3d': '0 10px 20px rgba(0,0,0,0.3)',
      },
    },
  },
  plugins: [],
}
