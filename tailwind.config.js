/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx,mdx}",
    "./components/**/*.{js,jsx,ts,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Driven by CSS variables so the Teal -> Gold VIP morph
        // is a single data-attribute swap at runtime (see globals.css).
        bg: "var(--bg)",
        panel: "var(--panel)",
        "panel-2": "var(--panel-2)",
        "panel-3": "var(--panel-3)",
        line: "var(--line)",
        "line-2": "var(--line-2)",
        brand: "var(--brand)",
        "brand-2": "var(--brand-2)",
        "brand-ink": "var(--brand-ink)",
        coral: "var(--coral)",
        amber: "var(--amber)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        "muted-2": "var(--muted-2)",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-ui)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xl2: "16px",
      },
      boxShadow: {
        glow: "0 0 0 1px var(--line-2), 0 10px 40px -12px var(--glow)",
        lift: "0 18px 50px -20px rgba(0,0,0,.7)",
      },
      keyframes: {
        pulse2: {
          "0%,100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: ".55", transform: "scale(1.35)" },
        },
        rise: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        grow: { from: { width: "0" } },
      },
      animation: {
        pulse2: "pulse2 2s ease-in-out infinite",
        rise: "rise .5s cubic-bezier(.2,.7,.2,1) both",
        grow: "grow 1.1s cubic-bezier(.2,.7,.2,1) both",
      },
    },
  },
  plugins: [],
};
