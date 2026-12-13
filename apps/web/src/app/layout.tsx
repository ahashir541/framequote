import type { Metadata } from "next";
import { Inter, Noto_Nastaliq_Urdu, Playfair_Display } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "FrameQuote | Custom frames made in Pakistan", template: "%s | FrameQuote" },
  description: "Design your custom photo frame, see the exact price instantly, order with cash on delivery and track it to your door.",
  keywords: ["custom frames", "photo frame Pakistan", "frame price calculator", "picture framing Karachi"],
  manifest: "/manifest.webmanifest",
  openGraph: { type: "website", siteName: "FrameQuote", locale: "en_PK", title: "FrameQuote | Custom frames made in Pakistan", description: "Design your frame, see the price, track your order." },
};

export const viewport = { themeColor: "#7a4a2a" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${nastaliq.variable}`}>
      <body className="flex min-h-screen flex-col antialiased">
        {/* Hidden until focused: lets keyboard users jump past the menu */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
