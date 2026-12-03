import type { Config } from "tailwindcss";

/**
 * Tasarım yönü: sade veri odaklı koyu tema.
 *
 * Kurallar: nötr koyu yüzey, ince hairline çerçeve, tek vurgu rengi (accent),
 * ışıma/glow yok, gradyan yok. Hiyerarşiyi tipografi ve boşluk taşır.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: {
          950: "#08080A",
          900: "#0D0D10",
          800: "#131317",
          700: "#1A1A20",
        },
        /** Sayfadaki tek vurgu: canlı durum, birincil aksiyon, seçili sekme. */
        accent: {
          DEFAULT: "#FF2D55",
          soft: "#FF6B84",
        },
        win: "#4ADE9B",
        loss: "#FF7A8A",
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "InterVariable",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        score: [
          "clamp(2.4rem, 5vw, 3.6rem)",
          { lineHeight: "0.85", letterSpacing: "-0.04em" },
        ],
        "score-hero": [
          "clamp(3.5rem, 8vw, 7rem)",
          { lineHeight: "0.8", letterSpacing: "-0.05em" },
        ],
        rank: ["1.2rem", { lineHeight: "1", letterSpacing: "-0.04em" }],
      },
      borderRadius: {
        panel: "16px",
      },
      animation: {
        rise: "riseIn 520ms cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
