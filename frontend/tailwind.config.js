/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        mb: {
          bg: "var(--mb-bg)",
          surface: "var(--mb-surface)",
          "surface-2": "var(--mb-surface-2)",
          border: "var(--mb-border)",
          "input-border": "var(--mb-input-border)",
          text: "var(--mb-text)",
          "text-2": "var(--mb-text-2)",
          accent: "var(--mb-accent)",
          "accent-hover": "var(--mb-accent-hover)",
          "accent-soft": "var(--mb-accent-soft)",
          "accent-text": "var(--mb-accent-text)",
          star: "var(--mb-star)",
          danger: "var(--mb-danger)",
        },
        primary: "#6366F1", // Indigo-500
        secondary: "#A855F7", // Purple-500
        dark: "#0F172A", // Slate-900
      }
    },
  },
  plugins: [],
}
