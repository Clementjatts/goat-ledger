import type { Metadata } from "next";
import { HomeView } from "@/components/HomeView";

export const metadata: Metadata = {
  title: "The GOAT Ledger",
  alternates: { canonical: "/" },
  openGraph: { url: "https://goat.clementadegbenro.com/" },
};

export default function Page() {
  return <HomeView />;
}
