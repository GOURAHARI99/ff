/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#06070b",
        panel: "#0d0f17",
        fire: "#ff461e",
        gold: "#ffb800",
        cyan: "#00e5ff",
      },
      fontFamily: {
        display: ["Bebas Neue", "Barlow Condensed", "sans-serif"],
        tech: ["Orbitron", "sans-serif"],
        hud: ["Rajdhani", "sans-serif"],
        sans: ["DM Sans", "sans-serif"],
      },
    },
  },
  plugins: [],
};
