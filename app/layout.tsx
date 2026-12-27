import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { Header } from "@/components/Header";
import { RelatedLinks } from "@/components/RelatedLinks";
import { Footer } from "@/components/Footer";
import { StatViewProvider } from "@/components/StatView";
import { OG_DEFAULTS, RETRIEVED_ON, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// Self-hosted (latin subset, SIL OFL; see app/fonts/NOTICE) so the build
// never has to reach Google Fonts.
const display = localFont({
  variable: "--font-display",
  display: "swap",
  src: [
    { path: "./fonts/BarlowCondensed-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/BarlowCondensed-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/BarlowCondensed-800.woff2", weight: "800", style: "normal" },
  ],
});

const ui = localFont({
  variable: "--font-ui",
  display: "swap",
  src: [{ path: "./fonts/Inter-latin-variable.woff2", weight: "400 600", style: "normal" }],
});

const word = localFont({
  variable: "--font-word",
  display: "swap",
  src: [{ path: "./fonts/Oxanium-700.woff2", weight: "700", style: "normal" }],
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
    images: OG_DEFAULTS.images,
  },
  openGraph: {
    ...OG_DEFAULTS,
    url: SITE_URL,
    title: SITE_NAME,
    description:
      `Sourced career ledgers for Cristiano Ronaldo and Lionel Messi. Data retrieved ${RETRIEVED_ON}.`,
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable} ${word.variable}`}>
      <body>
        <StatViewProvider>
          <svg className="network" aria-hidden="true" viewBox="0 0 1200 800">
            {Array.from({ length: 36 }, (_, index) => {
              const x = ((index * 97) % 1200);
              const y = ((index * 53) % 800);
              const x2 = ((index * 131) % 1200);
              const y2 = ((index * 79) % 800);
              return <line key={index} x1={x} y1={y} x2={x2} y2={y2} stroke="rgb(140 200 230 / 0.16)" strokeWidth="1" />;
            })}
          </svg>
          <Header />
          <main>
            {children}
            <RelatedLinks />
          </main>
          <Footer />
        </StatViewProvider>
      </body>
    </html>
  );
}
