import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

/** Tek aile: Inter Variable — display ve gövde aynı font. */
const inter = localFont({
  src: "../fonts/InterVariable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
  title: "SPIKE.gg — Canlı Espor İstatistikleri",
  description:
    "Rekabetçi oyunlar için canlı maç skorları, turnuva takvimleri, oyuncu istatistikleri ve harita/ajan meta analizleri.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className={inter.variable}>
      <body>
        <div className="ambient" aria-hidden />
        {children}
      </body>
    </html>
  );
}
