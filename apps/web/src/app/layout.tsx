import type { Metadata } from "next";
import { Inter, Noto_Nastaliq_Urdu, Playfair_Display } from "next/font/google";
import "./globals.css";

// next/font downloads the fonts at build time and serves them from our own site,
// so there is no request to Google when a visitor opens the page.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

// Urdu font for later Urdu support. preload: false means it only downloads
// on a page that actually uses the font-urdu class.
const nastaliq = Noto_Nastaliq_Urdu({
  variable: "--font-nastaliq",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "FrameQuote",
  description: "Custom frame price calculator and order tracker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${nastaliq.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
