import type { Metadata } from "next";
import Link from "next/link";
import { summary, PLAYER_META, PLAYER_ORDER, type PlayerId } from "@/lib/data";
import { int, num } from "@/lib/format";
import { path, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Big games",
  description: "Champions League knockout goals, finals, late goals and a stated definition of top opposition.",
  alternates: { canonical: "/big-games/" },
  openGraph: { url: `${SITE_URL}/big-games/` },
};

const ROWS: { key: keyof typeof summary.big_games.ronaldo; label: string; id: string }[] = [
  { key: "ucl", label: "Champions League", id: "ucl" },
  { key: "ucl_knockout", label: "Champions League knockout", id: "knockout" },
  { key: "ucl_final", label: "Champions League final", id: "finals" },
  { key: "finals", label: "All finals", id: "finals" },
  { key: "world_cup", label: "World Cup", id: "world-cup" },
  { key: "world_cup_knockout", label: "World Cup knockout", id: "world-cup" },
  { key: "top_opposition", label: "Top opposition", id: "top-opposition" },
  { key: "late", label: "80th minute or later", id: "late" },
  { key: "equalisers", label: "Equalisers", id: "late" },
  { key: "winning_goals", label: "Winning goals", id: "late" },
];

function assistsLabel(ronaldo: { goals: number }, messi: { goals: number }) {
  const left = "assists" in ronaldo ? ronaldo.assists : null;
  const right = "assists" in messi ? messi.assists : null;
  if (typeof left !== "number" || typeof right !== "number") return "";
  return ` · assists ${int(left)} / ${int(right)}`;
}

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Big games</p>
      <div className="section-head"><h2>Finals, knockouts, late goals.</h2></div>
      <div className="dash-grid">
        {ROWS.map((row) => (
          <article className="dash-card" key={row.key}>
            <p className="kicker">{row.label}</p>
            <p><span className="name-ronaldo">{int(summary.big_games.ronaldo[row.key].goals)}</span> · <span className="name-messi">{int(summary.big_games.messi[row.key].goals)}</span></p>
            <span className="label">Goals{assistsLabel(summary.big_games.ronaldo[row.key], summary.big_games.messi[row.key])}</span>
          </article>
        ))}
      </div>
      <p className="lede">{summary.definition.top_opposition}</p>
      <div className="table-wrap">
        <table className="ledger-table loose">
          <thead>
            <tr><th>Cut</th><th>Ronaldo goals</th><th>Ronaldo assists</th><th>Messi goals</th><th>Messi assists</th></tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} id={row.id}>
                <td>{row.label}</td>
                <Cell player="ronaldo" bucket={row.key} field="goals" />
                <Cell player="ronaldo" bucket={row.key} field="assists" />
                <Cell player="messi" bucket={row.key} field="goals" />
                <Cell player="messi" bucket={row.key} field="assists" />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 36 }} id="leagues">By league</h2>
      <div className="columns">
        {PLAYER_ORDER.map((player) => (
          <section key={player}>
            <h3 className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{PLAYER_META[player].name}</h3>
            <table className="ledger-table loose">
              <thead><tr><th>League</th><th>Apps</th><th>Goals</th><th>Assists</th><th>Per game</th><th>G+A/90</th></tr></thead>
              <tbody>
                {summary.leagues[player].map((league) => (
                  <tr key={league.id}>
                    <td>{league.name}</td>
                    <td>{int(league.appearances)}</td>
                    <td>{int(league.goals)}</td>
                    <td>{int(league.assists)}</td>
                    <td>{num(league.goals_per_game)}</td>
                    <td>{num(league.goals_assists_per_90)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
      <p style={{ marginTop: 24 }}><Link className="watch" href={path("/goals/ronaldo")}>Open the goal log ▸</Link></p>
    </div>
  );
}

function Cell({ player, bucket, field }: { player: PlayerId; bucket: string; field: "goals" | "assists" }) {
  const block = summary.big_games[player][bucket as keyof typeof summary.big_games.ronaldo] as { goals?: number; assists?: number };
  const value = block[field];
  return <td>{value === undefined ? "—" : int(value)}</td>;
}
