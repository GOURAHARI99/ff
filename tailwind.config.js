/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#090b0f",
        panel: "#11141a",
        acid: "#d9ff43",
      },
      fontFamily: {
        display: ["Barlow Condensed", "sans-serif"],
        tech: ["Orbitron", "sans-serif"],
        sans: ["DM Sans", "sans-serif"],
      },
    },
  },
  plugins: [],
};
