/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: Object.fromEntries([0, 1, 2, 3].map(i => [i, `var(--surface-${i})`])),
        content: Object.fromEntries([1, 2, 3, 4].map(i => [i, `var(--text-${i})`])),
        line: { 1: 'var(--border-1)', 2: 'var(--border-2)' },
        accent: 'var(--accent)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        danger: 'var(--danger)',
        ink: '#172033',
        navy: '#10233f',
        teal: '#1d8a82',
        paper: '#f7f8fa',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
