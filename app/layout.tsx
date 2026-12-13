import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Bodoni_Moda, IBM_Plex_Mono, Inter_Tight } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StatViewProvider } from "@/components/StatView";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const display = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
});

const ui = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
  weight: ["400", "500", "600"],
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description:
    "Career goals, assists, trophies and records for Cristiano Ronaldo and Lionel Messi, with every total tied to a published source and a stated definition.",
  alternates: { canonical: "/" },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: "Sourced career ledgers for Cristiano Ronaldo and Lionel Messi.",
    images: ["/og.png"],
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description:
      "Sourced career ledgers for Cristiano Ronaldo and Lionel Messi. Data retrieved 13 December 2026.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "The GOAT Ledger — 989 and 937 top-level career goals" }],
  },
  icons: {
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable} ${mono.variable}`}>
      <head>
        <link
          rel="preload"
          as="image"
          href="/brand/gl-mark-112.png"
          imageSrcSet="/brand/gl-mark-56.png 1x, /brand/gl-mark-112.png 2x"
          imageSizes="56px"
          fetchPriority="high"
        />
      </head>
      <body>
        <StatViewProvider>
          <div className="pitch-wash" aria-hidden="true" />
          <div className="pitch-bloom" aria-hidden="true" />
          <Header />
          <main>{children}</main>
          <Footer />
        </StatViewProvider>
      </body>
    </html>
  );
}
