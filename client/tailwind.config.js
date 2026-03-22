/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        theme: {
          primary: '#7C3AED',
          secondary: '#14B8A6',
          background: '#FAFAF9',
          surface: '#FFFFFF',
          text: '#1F2937',
          muted: '#6B7280',
          border: '#DDD6FE',
          success: '#0F766E',
          warning: '#D97706',
          error: '#DC2626',
        },
      },
      boxShadow: {
        panel: '0 10px 30px rgba(15, 23, 42, 0.08)',
        soft: '0 6px 18px rgba(15, 23, 42, 0.06)',
      },
    },
  },
  plugins: [],
};


