/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        brand: {
          50: '#f0f7ff',
          100: '#daeaff',
          200: '#b9d5ff',
          300: '#8bbaff',
          400: '#5a96ff',
          500: '#3a7bf5',
          600: '#1e5ce0',
          700: '#0F3460',
          800: '#0d2c4f',
          900: '#0a2240',
          950: '#071630'
        },
        accent: {
          50: '#ecfef5',
          100: '#d1fae5',
          200: '#a6f0cd',
          300: '#6ee1b0',
          400: '#34d399',
          500: '#16C79A',
          600: '#0a8f6b',
          700: '#086b54'
        },
        data: {
          orange: '#FF6B35',
          red: '#ef4444',
          yellow: '#f59e0b'
        }
      },
      fontFamily: {
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'Menlo', 'monospace']
      },
      boxShadow: {
        'glow': '0 0 20px rgba(22, 199, 154, 0.3)'
      }
    },
  },
  plugins: [],
};
