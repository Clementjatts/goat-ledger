import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Barlow_Condensed, Inter, Oxanium } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StatViewProvider } from "@/components/StatView";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";
import "./v6.css";

const display = Barlow_Condensed({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["600", "700", "800"],
});

const ui = Inter({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
  weight: ["400", "500", "600"],
});

const word = Oxanium({
  subsets: ["latin"],
  variable: "--font-word",
  display: "swap",
  weight: ["700"],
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
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "The GOAT Ledger" }],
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
          <main>{children}</main>
          <Footer />
        </StatViewProvider>
      </body>
    </html>
  );
}
