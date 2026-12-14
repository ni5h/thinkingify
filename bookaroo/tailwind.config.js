/** @type {import('tailwindcss').Config} */
// 🎨 Bookaroo's paint box! Every colour in the app comes from this list.
// Bookaroo and Thinkingify are one family, so these match ui/tailwind.config.js.
// If a colour changes there, change it here too.
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        ink: '#16213B',        // dark navy, for words
        paper: '#EDF1F5',      // pale grey-blue, for the page behind everything
        cloud: '#D5DCE6',      // soft grey, for thin lines around boxes
        'cloud-soft': '#E3E8EF',
        amber: '#F5C26B',      // golden yellow, for little highlights
        muted: '#56627A',      // grey-blue, for quieter words
        navy: '#16213B',
        // The main colour: Thinkingify's teal green.
        moss: '#14746F',
        'moss-dark': '#0E5652',
        'moss-tint': '#DDF1EE',
      },
      fontFamily: {
        display: ['Bricolage Grotesque', 'sans-serif'],
        sans: ['DM Sans', 'sans-serif'],
        mono: ['DM Mono', 'monospace'],
        hand: ['Caveat', 'cursive'],
      },
      borderRadius: {
        lg: '0.75rem',
        xl: '0.875rem',
        '2xl': '1.375rem',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        slideUp: 'slideUp 300ms ease-out',
      },
    },
  },
  plugins: [],
};
