/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
        "./screens/**/*.{js,ts,jsx,tsx}",
        "./components/**/*.{js,ts,jsx,tsx}",
        "./*.{js,ts,jsx,tsx}" // For files in root like App.tsx
    ],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                "primary": "#4267B2",
                "background-light": "#F0F2F5",
                "background-dark": "#101622",
                "surface-light": "#FFFFFF",
                "surface-dark": "#1C1E21",
                "text-primary-light": "#1C1E21",
                "text-primary-dark": "#FFFFFF",
                "text-secondary-light": "#606770",
                "text-secondary-dark": "#9da6b9",
                "border-light": "#E0E0E0",
                "border-dark": "#3b4354",
                "input-bg-light": "#FFFFFF",
                "input-bg-dark": "#1c1f27",
                fb: {
                    primary: '#1877F2',
                    secondary: '#4267B2',
                    bg: '#F0F2F5',
                }
            },
            fontFamily: {
                "display": ["Manrope", "sans-serif"]
            },
            borderRadius: {
                "DEFAULT": "0.25rem",
                "lg": "0.5rem",
                "xl": "0.75rem",
                "full": "9999px"
            },
        },
    },
    plugins: [],
}
