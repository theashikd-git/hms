/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef6ff", 100: "#d9ebff", 200: "#bcdcff", 300: "#8ec6ff",
          400: "#59a6ff", 500: "#3385fb", 600: "#1e66f0", 700: "#1751dc",
          800: "#1943b2", 900: "#1a3c8c",
        },
      },
    },
  },
  plugins: [],
};
