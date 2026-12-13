import type { Metadata } from "next";
import { MethodNote } from "@/components/MethodNote";
import { Scoreboard, VenueSplit, CategoryBars } from "@/components/Dashboards";
import { ShareControl } from "@/components/ShareControl";
import { MeetingWall } from "@/components/V6Features";
import { headToHead } from "@/lib/data";
import { int, noun, pluralise, prettyDate } from "@/lib/format";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Head to head",
  description: "Senior matches in which Cristiano Ronaldo and Lionel Messi both played, from the two match logs.",
  alternates: { canonical: "/head-to-head/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/head-to-head/` },
}, "head-to-head", "Head to head. Ronaldo and Messi. The GOAT Ledger.");

function resultLabel(winner: string | null) {
  if (winner === "ronaldo") return "Ronaldo";
  if (winner === "messi") return "Messi";
  if (winner === "draw") return "Draw";
  return "Score not recorded";
}

export default function Page() {
  const { summary, meetings, wikipedia, definition } = headToHead;
  return (
    <div className="frame page">
      <p className="kicker">Compare</p>
      <div className="section-head">
        <h2>Head to head.</h2>
        <ShareControl cardId="head-to-head" pathname="/head-to-head" />
      </div>
      <p className="lede">Every senior match in which both played, from the two logs.</p>
      <Scoreboard />
      <div className="dash-grid">
        <CategoryBars />
        <VenueSplit />
      </div>
      <div className="h2h-summary">
        <article className="name-ronaldo">
          <p className="kicker">Ronaldo</p>
          <b>{summary.ronaldo.wins}–{summary.ronaldo.draws}–{summary.ronaldo.losses}</b>
          <span>{pluralise(summary.ronaldo.goals, "goal")} · {pluralise(summary.ronaldo.assists, "assist")}</span>
        </article>
        <article>
          <p className="kicker">Meetings</p>
          <b>{int(summary.matches)}</b>
        </article>
        <article className="name-messi">
          <p className="kicker">Messi</p>
          <b>{summary.messi.wins}–{summary.messi.draws}–{summary.messi.losses}</b>
          <span>{pluralise(summary.messi.goals, "goal")} · {pluralise(summary.messi.assists, "assist")}</span>
        </article>
      </div>
      <p className="stat-note">The record is wins, draws and losses from that player’s side. One player’s win is the other’s loss.</p>
      <div className="table-wrap has-stack">
        <table className="ledger-table loose">
          <thead>
            <tr>
              <th>Competition</th>
              <th>Matches</th>
              <th>Ronaldo W</th>
              <th>Ronaldo G</th>
              <th>Ronaldo A</th>
              <th>Draws</th>
              <th>Messi W</th>
              <th>Messi G</th>
              <th>Messi A</th>
            </tr>
          </thead>
          <tbody>
            {summary.by_competition.map((row) => (
              <tr key={row.id}>
                <td>{row.name}</td>
                <td>{row.matches}</td>
                <td>{row.ronaldo_wins}</td>
                <td>{row.ronaldo_goals}</td>
                <td>{row.ronaldo_assists}</td>
                <td>{row.draws}</td>
                <td>{row.messi_wins}</td>
                <td>{row.messi_goals}</td>
                <td>{row.messi_assists}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="ledger-stack">
          {summary.by_competition.map((row) => (
            <li key={row.id}>
              <div className="stack-top"><span>{row.name}</span><span>{pluralise(row.matches, "match")}</span></div>
              <div className="stack-mid"><span className="name-ronaldo">Ronaldo</span><span>{pluralise(row.ronaldo_wins, "win")} · {pluralise(row.ronaldo_goals, "goal")} · {pluralise(row.ronaldo_assists, "assist")}</span></div>
              <div className="stack-bot"><span className="name-messi">Messi</span><span>{pluralise(row.messi_wins, "win")} · {pluralise(row.messi_goals, "goal")} · {pluralise(row.messi_assists, "assist")}</span></div>
            </li>
          ))}
        </ol>
      </div>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 36 }}>Every meeting</h2>
      <MeetingWall />
      <div className="table-wrap has-stack">
        <table className="ledger-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Competition</th>
              <th>Score</th>
              <th>Ronaldo</th>
              <th>Messi</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {meetings.map((row) => (
              <tr key={`${row.date}-${row.competition_id}`}>
                <td>{prettyDate(row.date)}</td>
                <td>{row.competition}</td>
                <td>{row.score ?? "—"}</td>
                <td>{pluralise(row.ronaldo.goals, "goal")}, {pluralise(row.ronaldo.assists, "assist")}</td>
                <td>{pluralise(row.messi.goals, "goal")}, {pluralise(row.messi.assists, "assist")}</td>
                <td>{resultLabel(row.winner)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="ledger-stack">
          {meetings.map((row) => (
            <li key={`${row.date}-${row.competition_id}`}>
              <div className="stack-top"><span>{prettyDate(row.date)}</span><span>{row.competition}</span></div>
              <div className="stack-mid"><span>{row.score ?? "Score not recorded"}</span><span>{resultLabel(row.winner)}</span></div>
              <div className="stack-bot"><span className="name-ronaldo">R {row.ronaldo.goals}g {row.ronaldo.assists}a</span><span className="name-messi">M {row.messi.goals}g {row.messi.assists}a</span></div>
            </li>
          ))}
        </ol>
      </div>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 36 }}>Wikipedia’s count</h2>
      <div className="prose">
        {wikipedia.available ? (
          <>
            <p>
              <a href={wikipedia.url}>Messi–Ronaldo rivalry</a>
              {wikipedia.updated ? `, summary last updated ${wikipedia.updated}` : ""}.
              {" "}The summary table counts {pluralise(wikipedia.summary_matches, "match")}: Messi {pluralise(wikipedia.summary_messi_wins, "win")}, {pluralise(wikipedia.summary_draws, "draw")}, Ronaldo {pluralise(wikipedia.summary_ronaldo_wins, "win")}, and {pluralise(wikipedia.summary_messi_goals, "goal")} and {pluralise(wikipedia.summary_ronaldo_goals, "goal")}.
              {" "}This ledger has {pluralise(summary.matches, "meeting")}, Ronaldo {summary.ronaldo.wins}–{summary.ronaldo.draws}–{summary.ronaldo.losses}, Messi {summary.messi.wins}–{summary.messi.draws}–{summary.messi.losses}, {pluralise(summary.ronaldo.goals, "goal")} and {pluralise(summary.messi.goals, "goal")}.
            </p>
            <p>
              Wikipedia’s competition rows: {wikipedia.by_competition.map((row) => `${row.competition} ${row.matches}`).join(", ")}.
              {" "}This ledger: {summary.by_competition.map((row) => `${row.name} ${row.matches}`).join(", ")}.
            </p>
            <p>
              The match-by-match table on that page lists {wikipedia.table_dates} dates. {wikipedia.table_dates_also_in_ledger} of them are the same day as a meeting here.
              {wikipedia.table_dates_one_day_off.length
                ? ` ${wikipedia.table_dates_one_day_off.map((iso) => prettyDate(iso)).join(", ")} ${wikipedia.table_dates_one_day_off.length === 1 ? "is" : "are"} one day off a ledger date, the same UTC-against-local pattern as the international lists.`
                : ""}
              {" "}{wikipedia.note}
            </p>
          </>
        ) : (
          <p>The Wikipedia rivalry article could not be read for this build. The meeting list above is only the two Transfermarkt feeds.</p>
        )}
      </div>
      <MethodNote>{definition}</MethodNote>
    </div>
  );
}
