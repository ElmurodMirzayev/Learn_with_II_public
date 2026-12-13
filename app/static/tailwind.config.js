/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./app/templates/**/*.html",
        "./app/static/js/**/*.js"
    ],
    theme: {
        extend: {
            colors: {
                ink: "#111827",
                paper: "#f7f7f2",
                brand: {
                    50: "#eef2ff",
                    100: "#e0e7ff",
                    500: "#6366f1",
                    600: "#4f46e5",
                    700: "#4338ca"
                },
                accent: "#f59e0b"
            },
            fontFamily: {
                sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
            },
            boxShadow: {
                soft: "0 18px 55px -28px rgba(17,24,39,.32)"
            }
        }
    },
    plugins: []
};
