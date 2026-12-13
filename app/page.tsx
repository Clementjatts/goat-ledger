import type { Metadata } from "next";
import { HomeView } from "@/components/HomeView";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "The GOAT Ledger",
  alternates: { canonical: "/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/` },
};

export default function Page() {
  return <HomeView />;
}
