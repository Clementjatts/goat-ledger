import type { Metadata } from "next";
import Link from "next/link";
import { summary, PLAYER_META, PLAYER_ORDER, type PlayerId } from "@/lib/data";
import { ShareControl } from "@/components/ShareControl";
import { int, num } from "@/lib/format";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Big games",
  description: "Champions League knockout goals, finals, late goals and a stated definition of top opposition.",
  alternates: { canonical: "/big-games/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/big-games/` },
}, "big-games", "Champions League goals. Ronaldo and Messi. The GOAT Ledger.");

const GROUPS: { title: string; keys: (keyof typeof summary.big_games.ronaldo)[] }[] = [
  { title: "Major finals and UCL knockouts", keys: ["ucl", "ucl_knockout", "ucl_final", "finals", "world_cup"] },
  { title: "Late and winning goals", keys: ["late", "equalisers", "winning_goals"] },
  { title: "Top opposition", keys: ["top_opposition", "world_cup_knockout"] },
];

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

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Big games</p>
      <div className="section-head">
        <h2>Finals, knockouts, late goals.</h2>
        <ShareControl cardId="big-games" pathname="/big-games" />
      </div>
      <div className="big-panel">
        {GROUPS.map((group) => (
          <section key={group.title} className="dash-card">
            <h3>{group.title}</h3>
            <div className="big-group">
              {group.keys.map((key) => {
                const label = ROWS.find((row) => row.key === key)?.label || key;
                const left = summary.big_games.ronaldo[key].goals;
                const right = summary.big_games.messi[key].goals;
                const max = Math.max(left, right, 1);
                return (
                  <div className="big-tile" key={key}>
                    <span className="label">{label}</span>
                    {" "}
                    <div className="big-nums"><b className="name-ronaldo">{int(left)}</b>{" "}<b className="name-messi">{int(right)}</b></div>
                    <div className="mini-compare" aria-hidden="true">
                      <i className="ron" style={{ width: `${(left / max) * 100}%` }} />
                      <i className="mes" style={{ width: `${(right / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <details className="how-counted"><summary>How this is counted</summary>
      <p className="lede">{summary.definition.top_opposition}</p>
      </details>
      <div className="table-wrap">
        <table className="ledger-table loose phone-rows">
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
            <table className="ledger-table loose phone-rows">
              <thead><tr><th>League</th><th>Apps</th><th>Goals</th><th>Assists</th><th>Per game</th><th>G+A/90</th></tr></thead>
              <tbody>
                {summary.leagues[player].map((league) => (
                  <tr key={league.id}>
                    <td>{league.name}</td>
                    <td data-label="Apps">{int(league.appearances)}</td>
                    <td data-label="Goals">{int(league.goals)}</td>
                    <td data-label="Assists">{int(league.assists)}</td>
                    <td data-label="Per game">{num(league.goals_per_game)}</td>
                    <td data-label="G+A per 90">{num(league.goals_assists_per_90)}</td>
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
  const label = `${player === "ronaldo" ? "Ronaldo" : "Messi"} ${field}`;
  return <td data-label={label} className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{value === undefined ? "—" : int(value)}</td>;
}
