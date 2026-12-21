import type { Metadata } from "next";
import { CompareBuilder } from "@/components/CompareBuilder";
import { GameStateSplit } from "@/components/GameStateSplit";
import { ScoringCalendar } from "@/components/ScoringCalendar";
import { ScoringRuns } from "@/components/ScoringRuns";
import { loadStatsModel } from "@/lib/stats-model";
import { Butterfly, CompareRadar, SideLegend } from "@/components/Dashboards";
import { ShareControl } from "@/components/ShareControl";
import { summary } from "@/lib/data";
import { int } from "@/lib/format";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";
import type { PlayerId } from "@/lib/data";

function PlayerCard({ player }: { player: PlayerId }) {
  const row = summary.players[player];
  return (
    <article className={`dash-card ${player} compare-side`}>
      <img src={`/players/${player}-cutout.webp`} alt="" width={160} height={200} />
      <h3>{player === "ronaldo" ? "Ronaldo" : "Messi"}</h3>
      <div className="home-tiles">
        <div className="stat"><span className="label">Goals</span>{" "}<b className="stat-value">{int(row.goals_top_level)}</b></div>
        <div className="stat"><span className="label">Assists</span>{" "}<b className="stat-value">{int(row.assists_top_level)}</b></div>
        <div className="stat"><span className="label">G+A</span>{" "}<b className="stat-value">{int(row.goals_top_level + row.assists_top_level)}</b></div>
        <div className="stat"><span className="label">Minutes</span>{" "}<b className="stat-value">{int(row.minutes_top_level)}</b></div>
      </div>
    </article>
  );
}

export const metadata: Metadata = withCard({
  title: "Comparison",
  description: "Filter both careers the same way and read the result side by side: game state of every goal, longest scoring runs and droughts, and a match-by-match scoring calendar.",
  alternates: { canonical: "/compare/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/compare/` },
}, "compare", "Goals per match. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  const stats = loadStatsModel();
  return (
    <div className="frame page">
      <p className="kicker">Compare</p>
      <div className="section-head">
        <h2>The same cut, both players.</h2>
        <ShareControl cardId="compare" pathname="/compare" />
      </div>
      <div className="compare-hero">
        <PlayerCard player="ronaldo" />
        <CompareRadar />
        <PlayerCard player="messi" />
      </div>
      <div className="dash-card efficiency">
        <h3>Per game</h3>
        <SideLegend />
        <Butterfly label="Goals / appearance" left={summary.players.ronaldo.goals_per_game_top_level} right={summary.players.messi.goals_per_game_top_level} />
        <Butterfly label="G+A / 90" left={summary.players.ronaldo.involvements_per_90_top_level} right={summary.players.messi.involvements_per_90_top_level} />
      </div>
      <GameStateSplit model={stats} players={["ronaldo", "messi"]} />
      <ScoringRuns model={stats} players={["ronaldo", "messi"]} />
      <CompareBuilder />
      <ScoringCalendar players={["ronaldo", "messi"]} />
    </div>
  );
}
