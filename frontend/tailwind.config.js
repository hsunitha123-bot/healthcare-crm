"""
Healthcare CRM - Frontend Configuration
"""
import type { Config } from "tailwindcss"
import tailwindcssAnimate from "tailwindcss-animate"
import { withUt } from "unplugin-twin-macro/vite"

const config: Config = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: ["class"],
  theme: {
    container: { center: true, padding: "2rem", screens: { "2xl": "1400px" } },
    extend: {
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
      colors: { primary: { 50: "#eff6ff", 100: "#dbeafe", 200: "#bfdbfe", 300: "#93c5fd", 400: "#60a5fa", 500: "#3b82f6", 600: "#2563eb", 700: "#1d4ed8", 800: "#1e40af", 900: "#1e3a8a", 950: "#172554" }, background: "hsl(var(--background))", foreground: "hsl(var(--foreground))" },
    },
  },
  plugins: [tailwindcssAnimate],
}
export default config
