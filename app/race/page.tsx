import type { Metadata } from "next";
import { RaceCards } from "@/components/Dashboards";
import { RaceChart } from "@/components/RaceChart";
import { ShareControl } from "@/components/ShareControl";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Race",
  description: "Cumulative goals and assists for Cristiano Ronaldo and Lionel Messi, by age and by match.",
  alternates: { canonical: "/race/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/race/` },
}, "race", "The race. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Compare</p>
      <div className="section-head">
        <h2>How the totals grew.</h2>
        <ShareControl cardId="race" pathname="/race" />
      </div>
      <RaceCards />
      <RaceChart />
    </div>
  );
}
