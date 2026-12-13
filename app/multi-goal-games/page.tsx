import type { Metadata } from "next";
import { MultiGoalGames } from "@/components/MultiGoalGames";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Multi-goal games",
  description: "Braces, hat-tricks and four-goal matches for Cristiano Ronaldo and Lionel Messi, from the same goal log.",
  alternates: { canonical: "/multi-goal-games/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/multi-goal-games/` },
}, "hat-tricks", "Hat-tricks, exactly three in a match. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  return <MultiGoalGames />;
}
