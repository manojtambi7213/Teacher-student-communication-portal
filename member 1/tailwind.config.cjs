/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172135",
        primary: "#5B5CE2",
        secondary: "#E8EBFF",
        mint: "#D7F4E9",
      },
      boxShadow: {
        soft: "0 24px 60px rgba(23, 33, 53, 0.12)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
