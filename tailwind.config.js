/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./features/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
    "./constants/**/*.{js,ts,jsx,tsx}",
  ],

  presets: [require("nativewind/preset")],

  theme: {
    extend: {
      colors: {
        // ─── Brand — Airbnb Coral ─────────────────────────────────────────
        primary: {
          DEFAULT: "#FF385C",
          dark: "#E31C5F",
          light: "#FF5A5F",
        },

        // ─── Neutrals ────────────────────────────────────────────────────
        surface: "#F9F5F4",
        background: "#FFFFFF",
        divider: "#F3F4F6",

        // ─── Border ──────────────────────────────────────────────────────
        // Supports both "border-border" and "border-border-light"
        border: {
          DEFAULT: "#E5E7EB",
          light: "#E5E7EB",
        },

        // ─── Text (camelCase) — used in features/ & newer files ──────────
        // className="text-textPrimary"  className="text-textSecondary"
        textPrimary: "#111827",
        textSecondary: "#6B7280",
        textMuted: "#9CA3AF",
        textInverse: "#FFFFFF",

        // ─── Text (hyphenated) — used in app/ & components/ ──────────────
        // className="text-text-primary"  className="text-text-secondary"
        text: {
          primary: "#111827",
          secondary: "#6B7280",
          muted: "#9CA3AF",
          inverse: "#FFFFFF",
        },

        // ─── Semantic ────────────────────────────────────────────────────
        success: "#10B981",
        warning: "#F59E0B",
        error: "#EF4444",
        info: "#3B82F6",
      },

      fontFamily: {
        sans: ["Inter_400Regular", "system-ui", "sans-serif"],
        medium: ["Inter_500Medium", "system-ui", "sans-serif"],
        semibold: ["Inter_600SemiBold", "system-ui", "sans-serif"],
        bold: ["Inter_700Bold", "system-ui", "sans-serif"],
      },

      borderRadius: {
        // NativeWind expects numeric values (dp), not strings with "px"
        sm: 6,
        md: 10,
        lg: 14,
        xl: 20,
        "2xl": 28,
      },
    },
  },

  plugins: [],
};
