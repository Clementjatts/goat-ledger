import type { Metadata } from "next";
import { HomeView } from "@/components/HomeView";

export const metadata: Metadata = {
  title: "The GOAT Ledger",
  alternates: { canonical: "/" },
  openGraph: { url: "https://goat.clementadegbenro.com/" },
};

export default function Page() {
  return (
    <>
      <link rel="preload" as="image" href="/bg/stadium.webp" type="image/webp" fetchPriority="high" />
      <link
        rel="preload"
        as="image"
        href="/photos/ronaldo-hero-v3-1100.avif"
        type="image/avif"
        imageSrcSet="/photos/ronaldo-hero-v3-640.avif 640w, /photos/ronaldo-hero-v3-1100.avif 1100w"
        imageSizes="(max-width: 800px) 100vw, 50vw"
        fetchPriority="high"
      />
      <HomeView />
    </>
  );
}
