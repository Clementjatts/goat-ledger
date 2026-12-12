import type { Metadata } from "next";
import { AgeChart } from "@/components/AgeChart";
import { Portrait } from "@/components/Portrait";
import { summary, PLAYER_META, PLAYER_ORDER } from "@/lib/data";
import { int, num } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Charts",
  description: "Goals by year, team, type and competition, plus the international tournament split.",
  alternates: { canonical: "/charts/" },
  openGraph: { url: `${SITE_URL}/charts/` },
};

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Charts</p>
      <div className="section-head">
        <h2>The same cuts, both players.</h2>
        <div className="medal-pair">
          <Portrait player="ronaldo" size={72} />
          <Portrait player="messi" size={72} />
        </div>
      </div>
      <AgeChart />
      <div className="columns" id="type">
        {PLAYER_ORDER.map((player) => {
          const bar = player === "ronaldo" ? "var(--oxblood)" : "var(--slate)";
          const types = summary.charts[player].by_type;
          const max = Math.max(...types.map((item) => item.value));
          return (
            <section key={player}>
              <h3 className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{PLAYER_META[player].name} · goal type</h3>
              {types.map((item) => (
                <div className="bar-row" key={item.key}>
                  <span>{item.key.replaceAll("_", " ")}</span>
                  <div className="bar-track"><i style={{ width: `${(item.value / max) * 100}%`, background: bar }} /></div>
                  <span>{item.value}</span>
                </div>
              ))}
            </section>
          );
        })}
      </div>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 40 }} id="international">International tournaments</h2>
      <div className="table-wrap has-stack">
        <table className="ledger-table loose">
          <thead>
            <tr><th>Tournament</th><th>Ronaldo G</th><th>Ronaldo A</th><th>Ronaldo apps</th><th>Messi G</th><th>Messi A</th><th>Messi apps</th></tr>
          </thead>
          <tbody>
            {mergeInternational().map((row) => (
              <tr key={row.id}>
                <td>{row.label}</td>
                <td>{int(row.ronaldo?.goals)}</td>
                <td>{int(row.ronaldo?.assists)}</td>
                <td>{int(row.ronaldo?.appearances)}</td>
                <td>{int(row.messi?.goals)}</td>
                <td>{int(row.messi?.assists)}</td>
                <td>{int(row.messi?.appearances)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="ledger-stack">
          {mergeInternational().map((row) => (
            <li key={row.id}>
              <div className="stack-top"><span>{row.label}</span></div>
              <div className="stack-mid"><span className="name-ronaldo">Ronaldo</span><span>{int(row.ronaldo?.goals)} goals · {int(row.ronaldo?.assists)} assists · {int(row.ronaldo?.appearances)} apps</span></div>
              <div className="stack-bot"><span className="name-messi">Messi</span><span>{int(row.messi?.goals)} goals · {int(row.messi?.assists)} assists · {int(row.messi?.appearances)} apps</span></div>
            </li>
          ))}
        </ol>
      </div>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 40 }} id="partners">Partners</h2>
      <p className="lede">Top-level only. Providers are the teammates named on the goal. Scorers are the teammates named in the match report for an assist.</p>
      <div className="columns">
        {PLAYER_ORDER.map((player) => {
          const tone = player === "ronaldo" ? "name-ronaldo" : "name-messi";
          const pack = summary.partners[player];
          return (
            <section key={player}>
              <h3 className={tone}>{PLAYER_META[player].name}</h3>
              <h4 className="label">Set up his goals</h4>
              <table className="ledger-table loose">
                <thead><tr><th>Player</th><th>Goals</th></tr></thead>
                <tbody>
                  {pack.top_providers.slice(0, 5).map((row) => (
                    <tr key={row.name}><td>{row.name}</td><td>{row.count}</td></tr>
                  ))}
                </tbody>
              </table>
              <h4 className="label" style={{ marginTop: 18 }}>Scored his assists</h4>
              <table className="ledger-table loose">
                <thead><tr><th>Player</th><th>Goals</th></tr></thead>
                <tbody>
                  {pack.top_scorers.slice(0, 5).map((row) => (
                    <tr key={row.name}><td>{row.name}</td><td>{row.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>
      <p className="stat-note">Goals per game, top-level: Ronaldo {num(summary.players.ronaldo.goals_per_game_top_level)} · Messi {num(summary.players.messi.goals_per_game_top_level)}. Goals and assists per 90: {num(summary.players.ronaldo.involvements_per_90_top_level)} and {num(summary.players.messi.involvements_per_90_top_level)}.</p>
    </div>
  );
}

function mergeInternational() {
  const ids = [...new Set([...summary.international.ronaldo, ...summary.international.messi].map((row) => row.id))];
  return ids.map((id) => ({
    id,
    label: summary.international.ronaldo.find((row) => row.id === id)?.label || summary.international.messi.find((row) => row.id === id)?.label || id,
    ronaldo: summary.international.ronaldo.find((row) => row.id === id),
    messi: summary.international.messi.find((row) => row.id === id),
  }));
}
