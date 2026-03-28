/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        profit: 'var(--success)',
        loss: 'var(--danger)',
        primary: 'var(--primary)',
        secondary: 'var(--secondary)',
        dark: 'var(--bg-dark)',
        darker: 'var(--bg-darker)',
        surface: 'var(--bg-surface)',
        'card-bg': 'var(--bg-card)',
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'stitch': '16px',
        'stitch-lg': '24px',
      },
      boxShadow: {
        'stitch': '0 4px 12px rgba(0, 0, 0, 0.25)',
        'stitch-lg': '0 8px 24px rgba(0, 0, 0, 0.3)',
      },
    },
  },
  plugins: [],
}
