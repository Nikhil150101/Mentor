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
        primary: "#c4c0ff",
        "primary-reference": "#6C63FF",
        "primary-container": "#8781ff",
        "on-primary-fixed": "#100069",
        secondary: "#41e4c0",
        "secondary-reference": "#00C9A7",
        "secondary-container": "#00c7a5",
        "on-secondary-container": "#004d3f",
        "surface-dim": "#131318",
        surface: "#131318",
        "surface-container-lowest": "#0e0e13",
        "surface-container-low": "#1b1b20",
        "surface-container": "#1f1f24",
        "surface-container-high": "#2a292f",
        "surface-container-highest": "#35343a",
        "surface-bright": "#39393e",
        "outline-variant": "#464555",
        "on-surface-variant": "#c7c4d8",
        dark: "#131318",
        card: "#1b1b20",
      },
      fontFamily: {
        sans: ['var(--font-roboto)', 'sans-serif'],
        inter: ['var(--font-inter)', 'sans-serif'],
      },
      boxShadow: {
        'ambient': '0px 20px 40px rgba(108, 99, 255, 0.08)',
      },
    },
  },
  plugins: [],
};
export default config;
