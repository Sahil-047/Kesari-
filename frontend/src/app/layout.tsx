import type { Metadata, Viewport } from "next";
import { FONT_VARIABLES } from "@/lib/fonts";
import "./globals.css";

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
    <html lang="en" className={`${FONT_VARIABLES} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
