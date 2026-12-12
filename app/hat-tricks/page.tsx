import type { Metadata } from "next";
import tricks from "@/data/generated/hat-tricks.json";
import { PLAYER_META } from "@/lib/data";
import { prettyDate, score, teamShort } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Hat-tricks",
  description: "Top-level matches with three or more goals in this ledger.",
  alternates: { canonical: "/hat-tricks/" },
  openGraph: { url: `${SITE_URL}/hat-tricks/` },
};

export default function Page() {
  const ronaldo = tricks.filter((row) => row.player === "ronaldo").length;
  const messi = tricks.filter((row) => row.player === "messi").length;
  return (
    <div className="frame page">
      <p className="kicker">Hat-tricks</p>
      <div className="section-head"><h2>Three or more, one match.</h2></div>
      <p className="lede">Counted from the top-level goal log. Ronaldo {ronaldo}. Messi {messi}. A published hat-trick list that uses another cut will not match this one exactly, and this page does not borrow a number it cannot recount.</p>
      <div className="table-wrap has-stack">
        <table className="ledger-table loose">
          <thead><tr><th>Date</th><th>Player</th><th>Team</th><th>Competition</th><th>Opponent</th><th>Goals</th><th>Minutes</th><th>Score</th><th>Watch</th></tr></thead>
          <tbody>
            {tricks.map((row) => (
              <tr key={`${row.player}-${row.match_id}`}>
                <td>{prettyDate(row.date)}</td>
                <td className={row.player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{PLAYER_META[row.player as "ronaldo" | "messi"].short}</td>
                <td>{teamShort(row.team)}</td>
                <td>{row.competition}</td>
                <td>{teamShort(row.opponent)}</td>
                <td>{row.goals}</td>
                <td>{row.minutes.join(", ")}</td>
                <td>{score(row.final_score)}</td>
                <td><a className="watch" href={row.watch.url} target="_blank" rel="noreferrer">Watch ▸</a></td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="ledger-stack">
          {tricks.map((row) => (
            <li key={`${row.player}-${row.match_id}`}>
              <div className="stack-top">
                <span className="stack-no">{prettyDate(row.date)} · {PLAYER_META[row.player as "ronaldo" | "messi"].short}</span>
                <a className="watch" href={row.watch.url} target="_blank" rel="noreferrer">Watch ▸</a>
              </div>
              <div className="stack-mid"><span>{teamShort(row.team)}</span><span>{row.competition}</span></div>
              <div className="stack-bot"><span>{teamShort(row.opponent)} · {row.goals} goals · {row.minutes.join(", ")}</span><span>{score(row.final_score)}</span></div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
