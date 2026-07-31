/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1B2430",
        parchment: "#F6F3EC",
        brass: "#B08D57",
        forest: "#2F5D50",
        rose: "#A63A3A",
        slate: {
          850: "#1e293b",
        },
      },
      fontFamily: {
        serif: ["Georgia", "'Iowan Old Style'", "'Times New Roman'", "serif"],
        sans: ["'Inter'", "-apple-system", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [],
};
