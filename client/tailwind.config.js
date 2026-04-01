/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#6C8AE4",
        secondary: "#B8C0FF",
        accent: "#FFD6A5",
        background: "#F9FAFB",
        surface: "#FFFFFF",
        text: "#2B2D42",
        muted: "#5C647A",
        line: "#D9E0FB",
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 50px rgba(108, 138, 228, 0.14)",
        panel: "0 14px 36px rgba(108, 138, 228, 0.1)",
      },
    },
  },
  plugins: [],
};


