/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#4F86C6",
        secondary: "#5CB8A8",
        accent: "#F4C95D",
        background: "#F8FAFC",
        surface: "#FFFFFF",
        text: "#1F2937",
        muted: "#6B7280",
      },
      boxShadow: {
        soft: "0 12px 32px rgba(79, 134, 198, 0.12)",
        card: "0 10px 30px rgba(15, 23, 42, 0.08)",
      },
      borderRadius: {
        panel: "24px",
      },
    },
  },
  plugins: [],
};


