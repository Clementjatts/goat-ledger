import type { Metadata } from "next";
import { Suspense } from "react";
import { OpponentExplorer } from "@/components/OpponentExplorer";
import { getOpponentCatalog } from "@/lib/opponent-catalog";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Opponents",
  description: "Every opponent Cristiano Ronaldo or Lionel Messi has scored or assisted against, with the partial record from the committed logs.",
  alternates: { canonical: "/opponents/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/opponents/` },
};

export default function Page() {
  const { opponents, coverage } = getOpponentCatalog();
  return (
    <Suspense fallback={<p className="frame loading">Opening the opponents…</p>}>
      <OpponentExplorer opponents={opponents} coverage={coverage} />
    </Suspense>
  );
}
