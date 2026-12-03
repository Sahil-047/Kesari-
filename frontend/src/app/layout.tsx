import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Pinyon_Script, Source_Sans_3 } from "next/font/google";
import "./globals.css";

/*
 * Storefront type: a flowing script for headings and a light, high-contrast
 * serif for everything else, a free stand-in for the Serandipity Boutique duo
 * (both SIL Open Font License, free for commercial use). To switch to the
 * licensed fonts later, replace these loaders with next/font/local and keep
 * the --font-script / --font-serif variable names. The Studio keeps its own
 * sans (--font-sans) for a working interface.
 */
const script = Pinyon_Script({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const serif = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

/** Studio (admin) interface only. */
const sans = Source_Sans_3({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kesari by Bhumika Patel",
  description:
    "Same traditions. New stories. Modern Indian couture in resham, zardozi, ari, cutdana and pitta tiki.",
};

export const viewport: Viewport = {
  themeColor: "#fbf7ee",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${script.variable} ${serif.variable} ${sans.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
