/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'app-bg': '#0b0f1a',
        'app-card': '#111827',
        'app-border': '#1e293b',
      },
      aspectRatio: {
        'poster': '2 / 3',
      },
    },
  },
  plugins: [],
}

