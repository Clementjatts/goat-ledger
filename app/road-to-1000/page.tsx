import type { Metadata } from "next";
import { MethodNote } from "@/components/MethodNote";
import { FixtureNote, RoadModule } from "@/components/RoadModule";
import { SegmentRing } from "@/components/Dashboards";
import { ShareControl } from "@/components/ShareControl";
import { road } from "@/lib/data";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Road to 1,000",
  description: "How many top-level goals Cristiano Ronaldo and Lionel Messi still need for 1,000, at the rates in the log.",
  alternates: { canonical: "/road-to-1000/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/road-to-1000/` },
}, "road", "Road to 1,000. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  const reached = road.players.ronaldo.reached || road.players.messi.reached;
  return (
    <div className="frame page">
      <p className="kicker">Compare</p>
      <div className="section-head">
        <h2>{reached ? "The 1,000th goal." : "Road to 1,000."}</h2>
        <ShareControl cardId="road" pathname="/road-to-1000" />
      </div>
      <p className="lede">How many top-level goals remain, at the rates already in the log.</p>
      <div className="columns">
        <SegmentRing player="ronaldo" />
        <SegmentRing player="messi" />
      </div>
      <RoadModule />
      <div className="columns">
        <section>
          <h3 className="name-ronaldo">Ronaldo’s list</h3>
          <FixtureNote player="ronaldo" />
        </section>
        <section>
          <h3 className="name-messi">Messi’s list</h3>
          <FixtureNote player="messi" />
        </section>
      </div>
      <p className="stat-note">
        Both columns use the same windows and the same rounding. A date is the fixture that sits at that match count. It assumes he plays every listed fixture and no match that is not on the list. The non-penalty switch does not change this page: the milestone is every top-level goal.
      </p>
      <MethodNote>{road.definition}</MethodNote>
    </div>
  );
}
