import type { Metadata } from "next";
import compare from "@/data/generated/compare-index.json";
import { RaceCards } from "@/components/Dashboards";
import { RaceChart } from "@/components/RaceChart";
import { SameAgeChart } from "@/components/SameAgeChart";
import { ShareControl } from "@/components/ShareControl";
import { ViewControls } from "@/components/ViewControls";
import { buildCurves } from "@/lib/career-age.mjs";
import { summary } from "@/lib/data";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

const dob = {
  ronaldo: summary.players.ronaldo.dob,
  messi: summary.players.messi.dob,
};
const curves = buildCurves(compare.players, dob);

function slim(points: { date: string; index: number; goals: number; nonPenalty: number; assists: number; appearances: number }[]) {
  return points.map((point) => ({
    date: point.date,
    index: point.index,
    goals: point.goals,
    nonPenalty: point.nonPenalty,
    assists: point.assists,
    appearances: point.appearances,
  }));
}

export const metadata: Metadata = withCard({
  title: "Race",
  description: "Cumulative goals and assists for Cristiano Ronaldo and Lionel Messi, by age and by match.",
  alternates: { canonical: "/race/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/race/` },
}, "race", "The race. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  return (
    <div className="frame page">
      <ViewControls />
      <p className="kicker">Compare</p>
      <div className="section-head">
        <h2>How the totals grew.</h2>
        <ShareControl cardId="race" pathname="/race" />
      </div>
      <SameAgeChart model={{
        asOf: summary.retrieved_on,
        dob,
        curves: { ronaldo: slim(curves.ronaldo), messi: slim(curves.messi) },
        definition: "Each step is the cumulative top-level total after a match, at that player's age in completed years and days since the date of birth in the ledger. The line stays flat between matches. Assists are the match-feed count. Appearances are top-level matches played. Youth and reserve matches are excluded. Nothing is added after the last recorded match.",
      }} />
      <RaceCards />
      <RaceChart />
    </div>
  );
}
