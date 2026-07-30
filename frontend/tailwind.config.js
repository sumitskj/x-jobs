/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0D0F14",
          panel: "#151822",
          raised: "#1B1F2B",
          line: "#262B39",
        },
        signal: {
          amber: "#FFB454",
          cyan: "#6FE3D9",
          green: "#7CD992",
          red: "#FF6B6B",
        },
        ash: {
          100: "#F2F4F7",
          300: "#C4CAD4",
          500: "#8B93A1",
          700: "#5A6070",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
        body: ["'Inter'", "sans-serif"],
      },
      backgroundImage: {
        scanline:
          "repeating-linear-gradient(180deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 3px)",
      },
      keyframes: {
        "pulse-dot": {
          "0%, 100%": { opacity: 1, boxShadow: "0 0 0 0 rgba(255,180,84,0.55)" },
          "50%": { opacity: 0.6, boxShadow: "0 0 0 6px rgba(255,180,84,0)" },
        },
        sweep: {
          "0%": { backgroundPosition: "0% 0%" },
          "100%": { backgroundPosition: "0% 200%" },
        },
      },
      animation: {
        "pulse-dot": "pulse-dot 2s ease-in-out infinite",
        sweep: "sweep 6s linear infinite",
      },
    },
  },
  plugins: [],
}

