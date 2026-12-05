/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['Lora', 'Georgia', 'serif'],
      },
      colors: {
        priority: {
          high: '#C2185B',
          medium: '#E8A33D',
          low: '#8CC63F',
        },
        dessert: {
          berry: '#C2185B',
          mandarin: '#7CB518',
          daisy: '#FBCFE0',
          vanilla: '#FFF5F9',
          kiwi: '#A4D233',
          tropicana: '#6B9B16',
        },
        olive: {
          50: '#FFF5F9',
          100: '#FFE9F1',
          200: '#FBCFE0',
          300: '#F8A8C8',
          400: '#F472B0',
          500: '#E0479A',
          600: '#C42E83',
          700: '#9C1F6A',
          800: '#5C2A4A',
          900: '#2E1230',
          950: '#1E0A21',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'slide-down': 'slideDown 0.2s ease-out',
        'pulse-ring': 'pulseRing 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseRing: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
      },
    },
  },
  plugins: [],
};
