import type { Metadata } from "next";
import { summary } from "@/lib/data";
import { prettyDate } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Methodology",
  description: "Definitions, source totals, and the gaps between them for Cristiano Ronaldo and Lionel Messi.",
  alternates: { canonical: "/sources/" },
  openGraph: { url: `${SITE_URL}/sources/` },
};

export default function Page() {
  const gap = summary.national_gap;
  return (
    <div className="frame page">
      <p className="kicker">Methodology</p>
      <div className="section-head"><h2>What is being counted.</h2></div>
      <div className="prose">
        <p>The event log was retrieved from Transfermarkt on {summary.retrieved_on}. Ronaldo’s latest played match in that feed is {prettyDate(summary.players.ronaldo.latest_played)}. Messi’s is {prettyDate(summary.players.messi.latest_played)}. Nothing in the log was typed in by hand. Where a total could not be tied to a row, this page says so.</p>
        <p>{summary.definition.top_level}</p>
        <p>That cut produces {summary.players.ronaldo.goals_top_level} goals for Ronaldo and {summary.players.messi.goals_top_level} for Messi. The Wikipedia top-level list of 4 December 2026 says the same pair, 988 and 937. Club goals also match its split: Ronaldo 610 league, 57 cup, 175 continental; Messi 579 league, 71 cup, 161 continental. MLS Cup Playoffs are inside Messi’s league figure. The Arab Club Champions Cup is inside Ronaldo’s continental figure and is flagged on those rows.</p>
        <p>Transfermarkt’s all-goals footer is larger because it keeps youth and reserve matches: {summary.players.ronaldo.goals_all} and {summary.players.messi.goals_all}. Six of Ronaldo’s and three of Messi’s “international friendlies” were played for a youth or Olympic selection. They are excluded from the top-level total. The senior international lists then contain 146 Portugal goals and 126 Argentina goals, the same counts as Wikipedia’s goal-by-goal pages. Ronaldo’s dates match those pages exactly. {gap.messi.matched_on_adjacent_day} of Messi’s dates differ by one day, which fits Transfermarkt storing UTC against Wikipedia’s local match date. After that allowance, no senior international goal is left unmatched.</p>
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>Youth friendlies moved out of the senior total</h2>
        <ul>
          {summary.players.ronaldo.youth_selection_goals.concat(summary.players.messi.youth_selection_goals).map((goal) => (
            <li key={`${goal.date}-${goal.team}-${goal.minute}`}>{prettyDate(goal.date)} · {goal.team} v {goal.opponent} · {goal.minute}</li>
          ))}
        </ul>
        <p>{summary.definition.assists} Top-level assist rows: Ronaldo {summary.players.ronaldo.assists_top_level}, Messi {summary.players.messi.assists_top_level}. All matches in the feed, including youth: {summary.players.ronaldo.assists_all} and {summary.players.messi.assists_all}. Transfermarkt’s <em>assistsOfficial</em> flag is not used. It is blank for almost all La Liga goals, so it is not an Opta total.</p>
        <p>Published assist figures that use another definition: Wikipedia via goatnumbers, 10 December 2026, Messi 428 and Ronaldo 261. messivsronaldo.app all assist types, retrieved 12 December 2026, 534 and 354, including deflections, rebounds and penalties won. Sporting News, 8 December 2026, lists 293 for Ronaldo only. MessiStat, the same day, prints both 409 and 407 as Messi’s “official” assists, and 451 under a Transfermarkt label. Those sentences disagree with each other and with this feed. They are shown, not averaged.</p>
        <p>Appearances are matches in which the feed says he played. Top-level appearances: Ronaldo {summary.players.ronaldo.appearances_top_level.toLocaleString("en-GB")}, Messi {summary.players.messi.appearances_top_level.toLocaleString("en-GB")}. The Messi figure matches the 1,187 cited by goatnumbers and MessiStat. The Ronaldo figure is one above the 1,347 cited by ESPN on 4 December and Sporting News on 8 December. Minutes in the same top-level set: {summary.players.ronaldo.minutes_top_level.toLocaleString("en-GB")} and {summary.players.messi.minutes_top_level.toLocaleString("en-GB")}. Goals per game: {summary.players.ronaldo.goals_per_game_top_level} and {summary.players.messi.goals_per_game_top_level}. Goals plus assists per 90, using the feed for all three parts: {summary.players.ronaldo.involvements_per_90_top_level} and {summary.players.messi.involvements_per_90_top_level}.</p>
        <p>{summary.definition.top_opposition}</p>
        <p>{summary.definition.winning_goal} {summary.definition.late_goal} {summary.definition.hat_trick}</p>
        <p>{summary.definition.watch}</p>
      </div>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 28 }}>Published goal totals</h2>
      <div className="table-wrap">
        <table className="ledger-table loose">
          <thead><tr><th>Source</th><th>As of</th><th>Ronaldo</th><th>Messi</th></tr></thead>
          <tbody>
            <tr>
              <td>This ledger, top-level</td><td>{summary.retrieved_on}</td>
              <td>{summary.players.ronaldo.goals_top_level}</td><td>{summary.players.messi.goals_top_level}</td>
            </tr>
            {summary.published.goals.map((source) => (
              <tr key={source.id}>
                <td><a className="watch" href={source.url}>{source.label}</a></td>
                <td>{source.as_of}</td>
                <td>{source.ronaldo ?? "—"}</td>
                <td>{source.messi ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 36 }}>Published assist totals</h2>
      <div className="table-wrap">
        <table className="ledger-table loose">
          <thead><tr><th>Source</th><th>As of</th><th>Ronaldo</th><th>Messi</th></tr></thead>
          <tbody>
            <tr>
              <td>This ledger, top-level feed</td><td>{summary.retrieved_on}</td>
              <td>{summary.players.ronaldo.assists_top_level}</td><td>{summary.players.messi.assists_top_level}</td>
            </tr>
            {summary.published.assists.map((source) => (
              <tr key={source.id}>
                <td><a className="watch" href={source.url}>{source.label}</a></td>
                <td>{source.as_of}</td>
                <td>{source.ronaldo ?? "—"}</td>
                <td>{source.messi ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="prose">
        {[...summary.published.goals, ...summary.published.assists].map((source) => (
          <p key={source.id}><strong style={{ color: "var(--ivory)", fontWeight: 500 }}>{source.label}.</strong> {source.note}</p>
        ))}
        <p>The site is not affiliated with either player, their clubs, Transfermarkt, Wikipedia, RSSSF, or the other publishers named above.</p>
      </div>
    </div>
  );
}
