import type { Metadata } from "next";
import { CompareBuilder } from "@/components/CompareBuilder";
import { CompareRadar } from "@/components/Dashboards";
import { summary } from "@/lib/data";
import { int } from "@/lib/format";
import { SITE_URL } from "@/lib/site";
import type { PlayerId } from "@/lib/data";

function PlayerCard({ player }: { player: PlayerId }) {
  const row = summary.players[player];
  return (
    <article className={`dash-card ${player} compare-side`}>
      <img src={`/players/${player}-cutout.webp`} alt="" width={160} height={200} />
      <h3>{player === "ronaldo" ? "Ronaldo" : "Messi"}</h3>
      <div className="home-tiles">
        <div><span className="label">Goals</span><b>{int(row.goals_top_level)}</b></div>
        <div><span className="label">Assists</span><b>{int(row.assists_top_level)}</b></div>
        <div><span className="label">G+A</span><b>{int(row.goals_top_level + row.assists_top_level)}</b></div>
        <div><span className="label">Minutes</span><b>{int(row.minutes_top_level)}</b></div>
      </div>
    </article>
  );
}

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
      <div className="compare-hero">
        <PlayerCard player="ronaldo" />
        <CompareRadar />
        <PlayerCard player="messi" />
      </div>
      <div className="dash-card efficiency">
        <h3>Per game</h3>
        <div className="paired"><span>Goals / appearance</span><i className="ron" style={{ width: `${summary.players.ronaldo.goals_per_game_top_level * 40}%` }} /><b className="name-ronaldo">{summary.players.ronaldo.goals_per_game_top_level}</b><i className="mes" style={{ width: `${summary.players.messi.goals_per_game_top_level * 40}%` }} /><b className="name-messi">{summary.players.messi.goals_per_game_top_level}</b></div>
        <div className="paired"><span>G+A / 90</span><i className="ron" style={{ width: `${summary.players.ronaldo.involvements_per_90_top_level * 30}%` }} /><b className="name-ronaldo">{summary.players.ronaldo.involvements_per_90_top_level}</b><i className="mes" style={{ width: `${summary.players.messi.involvements_per_90_top_level * 30}%` }} /><b className="name-messi">{summary.players.messi.involvements_per_90_top_level}</b></div>
      </div>
      <CompareBuilder />
    </div>
  );
}
