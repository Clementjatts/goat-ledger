import type { Metadata } from "next";
import { MultiGoalGames } from "@/components/MultiGoalGames";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Multi-goal games",
  description: "Braces, hat-tricks and four-goal matches for Cristiano Ronaldo and Lionel Messi, from the same goal log.",
  alternates: { canonical: "/multi-goal-games/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/multi-goal-games/` },
};

export default function Page() {
  return <MultiGoalGames />;
}
