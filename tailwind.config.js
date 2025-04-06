/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./views/**/*.hbs", // Scan Handlebars templates for Tailwind classes
    "./public/js/**/*.js", // Include if you use Tailwind classes in JS
  ],
  theme: {
    extend: {},
  },
  plugins: [
  ],
}