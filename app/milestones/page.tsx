import type { Metadata } from "next";
import assistsMessi from "@/data/generated/assists-messi.json";
import assistsRonaldo from "@/data/generated/assists-ronaldo.json";
import compare from "@/data/generated/compare-index.json";
import goalsMessi from "@/data/generated/goals-messi.json";
import goalsRonaldo from "@/data/generated/goals-ronaldo.json";
import honours from "@/data/generated/honours.json";
import individual from "@/data/generated/individual-honours.json";
import { MilestonesTimeline, type Milestone } from "@/components/MilestonesTimeline";
import { buildMilestones } from "@/lib/milestones.mjs";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Milestones",
  description: "Goal milestones, trophy finals, Ballons d'Or and debuts for Cristiano Ronaldo and Lionel Messi, dated from the ledger.",
  alternates: { canonical: "/milestones/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/milestones/` },
};

const model = buildMilestones({
  goals: { ronaldo: goalsRonaldo, messi: goalsMessi },
  assists: { ronaldo: assistsRonaldo, messi: assistsMessi },
  honours,
  individual,
  matches: compare.players,
});

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Timeline</p>
      <div className="section-head"><h2>Milestones, on one spine.</h2></div>
      <MilestonesTimeline model={{
        events: model.events as Milestone[],
        omitted: model.omitted,
        definition: "Goal marks are the first top-level goal and every 100th after it, in date order from the goal log. A trophy is a season in the Wikipedia team honours that also has a top-level final in the goal log. The date, opponent and score come from that final. Ballons d'Or are the individual-honours rows in the Ballon d'Or family. Debuts are the first club match and the first senior international in the match index.",
      }} />
    </div>
  );
}
