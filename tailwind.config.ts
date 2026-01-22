import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      colors: {
        // Locked color system
        background: "rgb(2 6 23)", // slate-950
        foreground: "rgb(248 250 252)", // slate-50
        border: "rgb(30 41 59)", // slate-800

        // Semantic states only
        success: "rgb(34 197 94)", // emerald-500
        warning: "rgb(251 191 36)", // amber-400
        error: "rgb(220 38 38)", // rose-600
      },
    },
  },
  plugins: [],
};

export default config;
