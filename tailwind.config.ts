import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        espresso: {
          950: "#120E0C",
          900: "#1C1613",
          800: "#2B221D",
          700: "#3D312A",
        },
        parchment: {
          50: "#FAF7F4",
          100: "#F4EFEA",
          200: "#EAE2DA",
          300: "#DDD2C7",
        },
        copper: {
          50: "#FBF0EA",
          100: "#F6DFD2",
          200: "#ECC4AE",
          300: "#E2A381",
          400: "#D97F52",
          500: "#C96A3B",
          600: "#B55228",
          700: "#96421F",
          800: "#783418",
        },
        ink: {
          900: "#1A1512",
          800: "#2A231E",
          700: "#3A312C",
          600: "#635852",
          500: "#786C65",
          400: "#8F837B",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-outfit)", "system-ui", "sans-serif"],
        cinzel: ["var(--font-cinzel)", "serif"],
        cormorant: ["var(--font-cormorant)", "serif"],
        script: ["var(--font-script)", "cursive"],
        playfair: ["var(--font-playfair)", "serif"],
        spacemono: ["var(--font-spacemono)", "monospace"],
        spacegrotesk: ["var(--font-spacegrotesk)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
