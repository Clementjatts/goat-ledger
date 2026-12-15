import type { Metadata } from "next";
import { HomeView } from "@/components/HomeView";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";
import { summary } from "@/lib/data";

export const metadata: Metadata = withCard({
  title: "The GOAT Ledger",
  alternates: { canonical: "/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/` },
}, "goals", `Top-level career goals. Ronaldo ${summary.players.ronaldo.goals_top_level}, Messi ${summary.players.messi.goals_top_level}. The GOAT Ledger.`);

export default function Page() {
  return <HomeView />;
}
