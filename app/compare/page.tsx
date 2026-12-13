import type { Metadata } from "next";
import { CompareBuilder } from "@/components/CompareBuilder";
import { CompareRadar } from "@/components/Dashboards";
import { summary } from "@/lib/data";
import { int } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Comparison",
  description: "Filter both careers the same way and read the result side by side.",
  alternates: { canonical: "/compare/" },
  openGraph: { url: `${SITE_URL}/compare/` },
};

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Compare</p>
      <div className="section-head"><h2>The same cut, both players.</h2></div>
      <CompareRadar />
      <div className="scoreboard">
        <article className="dash-card ronaldo"><p className="kicker">Ronaldo</p><b>{int(summary.players.ronaldo.goals_top_level)}</b><span>goals · {int(summary.players.ronaldo.assists_top_level)} assists</span></article>
        <article className="dash-card messi"><p className="kicker">Messi</p><b>{int(summary.players.messi.goals_top_level)}</b><span>goals · {int(summary.players.messi.assists_top_level)} assists</span></article>
      </div>
      <CompareBuilder />
    </div>
  );
}
