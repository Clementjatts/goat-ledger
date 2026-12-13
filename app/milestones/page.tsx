import type { Metadata } from "next";
import assistsMessi from "@/data/generated/assists-messi.json";
import assistsRonaldo from "@/data/generated/assists-ronaldo.json";
import compare from "@/data/generated/compare-index.json";
import goalsMessi from "@/data/generated/goals-messi.json";
import goalsRonaldo from "@/data/generated/goals-ronaldo.json";
import honours from "@/data/generated/honours.json";
import individual from "@/data/generated/individual-honours.json";
import { MilestonesTimeline, type Milestone } from "@/components/MilestonesTimeline";
import type { ComponentProps } from "react";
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
        coverage: model.coverage as ComponentProps<typeof MilestonesTimeline>["model"]["coverage"],
        definition: "Goal marks are the first top-level goal and every 100th after it, in date order from the goal log. Every team honour in the Wikipedia list is included. When the goal log has a top-level final for that season, the card uses that match date, opponent and score. Otherwise the honour is season-dated and placed at the end of the season, with no invented day. Ballons d'Or are the individual-honours rows in the Ballon d'Or family, shown by award year. Debuts are the first club match and the first senior international in the match index.",
      }} />
    </div>
  );
}
