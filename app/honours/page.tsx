import type { Metadata } from "next";
import { HonoursGrid } from "@/components/HonoursGrid";
import { HonoursTimeline } from "@/components/HonoursTimeline";
import { ShareControl } from "@/components/ShareControl";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Individual honours",
  description: "Ballons d’Or, Golden Boots, FIFA Best and the other individual awards Wikipedia lists for both players.",
  alternates: { canonical: "/honours/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/honours/` },
}, "ballons", "Ballons d’Or. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Honours</p>
      <div className="section-head">
        <h2>Individual awards, season by season.</h2>
        <ShareControl cardId="ballons" pathname="/honours" />
      </div>
      <HonoursGrid />
      <details className="how-counted"><summary>Full timeline</summary><HonoursTimeline /></details>
    </div>
  );
}
