/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      typography: {
        DEFAULT: {
          css: {
            maxWidth: "none",
            color: "inherit",
            a: {
              color: "inherit",
              textDecoration: "underline",
            },
            strong: {
              color: "inherit",
            },
            code: {
              color: "inherit",
            },
            blockquote: {
              color: "inherit",
              borderLeftColor: "currentColor",
            },
          },
        },
      },
    },
  },
  plugins: [
    require("@tailwindcss/typography"),
    function({ addUtilities }) {
        const newUtilities = {
          '.scrollbar-thin': {
            'scrollbar-width': 'thin',
            'scrollbar-color': 'rgb(156 163 175 / 0.3) transparent',
          },}
          addUtilities(newUtilities)
        }
],
};
