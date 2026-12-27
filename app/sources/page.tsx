import type { Metadata } from "next";
import { SourceGaps } from "@/components/Insights";
import anatomy from "@/data/generated/anatomy.json";
import honoursTimeline from "@/data/generated/individual-honours.json";
import { headToHead, road, summary, viewStats } from "@/lib/data";
import { VideoCoverage } from "@/components/VideoCoverage";
import { longDate, pluralise, prettyDate } from "@/lib/format";
import { appearancesLine, clubBucketLine, wikipediaAssists, wikipediaGoals } from "@/lib/narrative";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Methodology",
  description: "Definitions, source totals, and the gaps between them for Cristiano Ronaldo and Lionel Messi.",
  alternates: { canonical: "/sources/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/sources/` },
};

function pct(part: number, whole: number): string {
  if (!whole) return "0%";
  return `${((part / whole) * 100).toFixed(1)}%`;
}

function PartnerCoverage() {
  return (
    <div className="table-wrap">
      <table className="ledger-table loose phone-rows">
        <thead>
          <tr><th>Field</th><th>Ronaldo</th><th>Messi</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Assister named</td>
            <td data-label="Ronaldo">{summary.partners.ronaldo.assister_named} of {summary.partners.ronaldo.goals} ({pct(summary.partners.ronaldo.assister_named, summary.partners.ronaldo.goals)})</td>
            <td data-label="Messi">{summary.partners.messi.assister_named} of {summary.partners.messi.goals} ({pct(summary.partners.messi.assister_named, summary.partners.messi.goals)})</td>
          </tr>
          <tr>
            <td>Penalty, no assist</td>
            <td data-label="Ronaldo">{summary.partners.ronaldo.penalty}</td>
            <td data-label="Messi">{summary.partners.messi.penalty}</td>
          </tr>
          <tr>
            <td>Direct free kick, no assist</td>
            <td data-label="Ronaldo">{summary.partners.ronaldo.free_kick}</td>
            <td data-label="Messi">{summary.partners.messi.free_kick}</td>
          </tr>
          <tr>
            <td>Solo run, no name</td>
            <td data-label="Ronaldo">{summary.partners.ronaldo.solo}</td>
            <td data-label="Messi">{summary.partners.messi.solo}</td>
          </tr>
          <tr>
            <td>Assister not recorded</td>
            <td data-label="Ronaldo">{summary.partners.ronaldo.assister_not_recorded} ({pct(summary.partners.ronaldo.assister_not_recorded, summary.partners.ronaldo.goals)})</td>
            <td data-label="Messi">{summary.partners.messi.assister_not_recorded} ({pct(summary.partners.messi.assister_not_recorded, summary.partners.messi.goals)})</td>
          </tr>
          <tr>
            <td>Goal page and match report disagree</td>
            <td data-label="Ronaldo">{summary.partners.ronaldo.assist_disagreements}</td>
            <td data-label="Messi">{summary.partners.messi.assist_disagreements}</td>
          </tr>
          <tr>
            <td>Scorer named on an assist</td>
            <td data-label="Ronaldo">{summary.partners.ronaldo.scorer_named} of {summary.partners.ronaldo.assists} ({pct(summary.partners.ronaldo.scorer_named, summary.partners.ronaldo.assists)})</td>
            <td data-label="Messi">{summary.partners.messi.scorer_named} of {summary.partners.messi.assists} ({pct(summary.partners.messi.scorer_named, summary.partners.messi.assists)})</td>
          </tr>
          <tr>
            <td>Scorer not recorded</td>
            <td data-label="Ronaldo">{summary.partners.ronaldo.scorer_not_recorded}</td>
            <td data-label="Messi">{summary.partners.messi.scorer_not_recorded}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function Page() {
  const gap = summary.national_gap;
  return (
    <div className="frame page">
      <p className="kicker">Methodology</p>
      <div className="section-head"><h2>What is being counted.</h2></div>
      <div className="sources-board">
        <article className="dash-card">
          <h3>Definitions</h3>
          <div className="pill-row">
            <span>Top-level senior</span>
            <span>Youth out</span>
            <span>MLS playoffs in</span>
            <span>Arab Cup flagged</span>
          </div>
          <p className="stat-note">Same rule for both players. Retrieved {summary.retrieved_on}.</p>
        </article>
        <article className="dash-card">
          <h3>Disputed</h3>
          <b className="name-ronaldo dispute-count">{summary.players.ronaldo.goals_disputed_arab}</b>
          <span className="dispute-copy">Arab Club Champions Cup goals in Ronaldo’s top-level total. Messi: {summary.players.messi.goals_disputed_arab}.</span>
        </article>
        <article className="dash-card">
          <h3>Gap</h3>
          <SourceGaps />
        </article>
      </div>
      <section className="video-method">
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>How video links are matched</h2>
        <VideoCoverage detail />
        <div className="prose">
          <p>Videos are matched by date, opponent and competition, with source priority official league or competition first, then official club or national team, then broadcaster, then fan uploads. Uncertain matches are left as “No verified video”, and fan uploads may disappear over time.</p>
          <p>Each link points to a specific video, never a search. A video is normally linked only when it names the opponent and the match date. For the Premier League archive, a fixture title that carries the season is enough, as is an official upload from the day of the match or the two days after. A few links rest on a title that identifies the fixture or the goal without printing the date, or open a career compilation at the time messivsronaldo.app lists for that goal or assist. Anything else stays “No verified video”. That is partial coverage. The same rule applies to both players.</p>
          <p>Assist links are labelled “Match highlights” unless the clip names the scorer he set up. “Full match” is used when the clip is a full match. A goal clip is labelled “Goal”. Fan uploads can be removed by their owners. Links are re-checked every week and taken off after two failed checks in a row. A Premier League archive link may need a free premierleague.com account. A Footballia full match needs a free Footballia account, and the time of the goal in the video is shown when you hover over the link.</p>
        </div>
      </section>
      <section className="video-method" id="distance">
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>How far out each goal was</h2>
        <div className="prose">
          <p>Each top-level goal shows the distance from where the shot was struck to the centre of the goal line, in metres. Most distances come from the shot maps on <a href="https://www.messivsronaldo.app/">messivsronaldo.app</a>. Where <a href="https://github.com/statsbomb/open-data">StatsBomb Open Data</a> covers the match, its shot location is used instead. Every penalty is set at 11 m, on the penalty spot.</p>
          <p>The shot map on each goals page uses the positions behind those distances, from the same two sources. Left, centre and right are seen facing the goal. Centre is the width of the six-yard box, and penalties are counted apart.</p>
          <p>The two sources were compared on every non-penalty goal they share. They agree to within 0.1 m on most, and the largest gap is 2.1 m. Goals are joined on date, minute and order within the match. Youth and reserve goals have no distance or position.</p>
        </div>
      </section>
      <section className="video-method" id="goal-details">
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>Goalkeepers, grounds and managers</h2>
        <div className="prose">
          <p>The goalkeeper, stadium, city, country, manager and shirt number for each top-level goal come from <a href="https://www.messivsronaldo.app/">messivsronaldo.app</a>. Each goal there is joined to ours on date and minute. The manager is the one in charge of the scorer’s team. A new goal can wait a day or two for its details.</p>
        </div>
      </section>
      <article className="dash-card">
        <h3>Youth friendlies moved out</h3>
        <div className="table-wrap">
          <table className="ledger-table loose phone-rows">
            <thead><tr><th>Date</th><th>Team</th><th>Opponent</th><th>Min</th></tr></thead>
            <tbody>
              {summary.players.ronaldo.youth_selection_goals.concat(summary.players.messi.youth_selection_goals).map((goal) => (
                <tr key={`${goal.date}-${goal.team}-${goal.minute}`}>
                  <td>{prettyDate(goal.date)}</td><td data-label="Team">{goal.team}</td><td data-label="Opponent">{goal.opponent}</td><td data-label="Minute">{goal.minute}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
      <details className="how-counted">
        <summary>How this is counted</summary>
      <div className="prose">
        <p>The event log was retrieved from Transfermarkt on {summary.retrieved_on}. Ronaldo’s latest played match in that feed is {prettyDate(summary.players.ronaldo.latest_played)}. Messi’s is {prettyDate(summary.players.messi.latest_played)}. Nothing in the log was typed in by hand. Where a total could not be tied to a row, this page says so.</p>
        <p>{summary.definition.top_level}</p>
        <p>That cut produces {summary.players.ronaldo.goals_top_level} goals for Ronaldo and {summary.players.messi.goals_top_level} for Messi. The Wikipedia top-level list of {longDate(wikipediaGoals.as_of)} said {wikipediaGoals.ronaldo} and {wikipediaGoals.messi}. {clubBucketLine()} MLS Cup Playoffs are inside Messi’s league figure. The Arab Club Champions Cup is inside Ronaldo’s continental figure and is flagged on those rows.</p>
        <p>Transfermarkt’s all-goals footer is larger because it keeps youth and reserve matches: {summary.players.ronaldo.goals_all} and {summary.players.messi.goals_all}. Six of Ronaldo’s and three of Messi’s “international friendlies” were played for a youth or Olympic selection. They are excluded from the top-level total. The senior international lists then contain 146 Portugal goals and 126 Argentina goals, the same counts as Wikipedia’s goal-by-goal pages. Ronaldo’s dates match those pages exactly. {gap.messi.matched_on_adjacent_day} of Messi’s dates differ by one day, which fits Transfermarkt storing UTC against Wikipedia’s local match date. After that allowance, no senior international goal is left unmatched.</p>
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>Youth friendlies moved out of the senior total</h2>
        <ul>
          {summary.players.ronaldo.youth_selection_goals.concat(summary.players.messi.youth_selection_goals).map((goal) => (
            <li key={`${goal.date}-${goal.team}-${goal.minute}`}>{prettyDate(goal.date)} · {goal.team} v {goal.opponent} · {goal.minute}</li>
          ))}
        </ul>
        <p>{summary.definition.assists} Top-level assist rows: Ronaldo {summary.players.ronaldo.assists_top_level}, Messi {summary.players.messi.assists_top_level}. All matches in the feed, including youth: {summary.players.ronaldo.assists_all} and {summary.players.messi.assists_all}. Transfermarkt’s <em>assistsOfficial</em> flag is not used. It is blank for almost all La Liga goals, so it is not an Opta total.</p>
        <p>{summary.definition.assisted_by}</p>
        <PartnerCoverage />
        <p>Published assist figures that use another definition: Wikipedia via goatnumbers, {longDate(wikipediaAssists.as_of)}, Messi {wikipediaAssists.messi} and Ronaldo {wikipediaAssists.ronaldo}. messivsronaldo.app all assist types, retrieved 12 December 2026, 534 and 354, including deflections, rebounds and penalties won. Sporting News, 8 December 2026, lists 293 for Ronaldo only. MessiStat, the same day, prints both 409 and 407 as Messi’s “official” assists, and 451 under a Transfermarkt label. Those sentences disagree with each other and with this feed. They are shown, not averaged.</p>
        <p>Appearances are matches in which the feed says he played. Top-level appearances: Ronaldo {summary.players.ronaldo.appearances_top_level.toLocaleString("en-GB")}, Messi {summary.players.messi.appearances_top_level.toLocaleString("en-GB")}. {appearancesLine()} Minutes in the same top-level set: {summary.players.ronaldo.minutes_top_level.toLocaleString("en-GB")} and {summary.players.messi.minutes_top_level.toLocaleString("en-GB")}. Goals per game: {summary.players.ronaldo.goals_per_game_top_level} and {summary.players.messi.goals_per_game_top_level}. Goals plus assists per 90, using the feed for all three parts: {summary.players.ronaldo.involvements_per_90_top_level} and {summary.players.messi.involvements_per_90_top_level}.</p>
        <p>{summary.definition.top_opposition}</p>
        <p>{summary.definition.winning_goal} {summary.definition.late_goal} {summary.definition.hat_trick}</p>
        <p>
          Top-level braces, exactly two goals in a match: Ronaldo {summary.multi_goal.ronaldo.top_level.brace}, Messi {summary.multi_goal.messi.top_level.brace}.
          Exactly three: Ronaldo {summary.multi_goal.ronaldo.top_level.hat_trick}, Messi {summary.multi_goal.messi.top_level.hat_trick}.
          Four or more: Ronaldo {summary.multi_goal.ronaldo.top_level.four_plus}, Messi {summary.multi_goal.messi.top_level.four_plus}.
          Three or more together: Ronaldo {summary.multi_goal.ronaldo.top_level.three_or_more}, Messi {summary.multi_goal.messi.top_level.three_or_more}.
          That combined figure is the earlier hat-trick count, 67 and 62. The difference from the hat-trick tab is only the matches with four or more goals, which used to be folded in. A brace has no separate published total here. All-recorded counts on the same page add the youth and reserve matches, under the same two-or-more rule.
        </p>
        <p>{summary.definition.watch}</p>
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>Road to 1,000</h2>
        <p>{road.definition} Ronaldo is on {road.players.ronaldo.goals}, so {road.players.ronaldo.remaining} remain. Messi is on {road.players.messi.goals}, so {road.players.messi.remaining} remain. {road.players.ronaldo.fixtures.note} {road.players.messi.fixtures.note}</p>
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>Head to head</h2>
        <p>{headToHead.definition} The feeds produce {pluralise(headToHead.summary.matches, "meeting")}. Ronaldo’s record in them is {pluralise(headToHead.summary.ronaldo.wins, "win")}, {pluralise(headToHead.summary.ronaldo.draws, "draw")}, {pluralise(headToHead.summary.ronaldo.losses, "loss")}, {pluralise(headToHead.summary.ronaldo.goals, "goal")} and {pluralise(headToHead.summary.ronaldo.assists, "assist")}. Messi’s is {pluralise(headToHead.summary.messi.wins, "win")}, {pluralise(headToHead.summary.messi.draws, "draw")}, {pluralise(headToHead.summary.messi.losses, "loss")}, {pluralise(headToHead.summary.messi.goals, "goal")} and {pluralise(headToHead.summary.messi.assists, "assist")}.</p>
        {headToHead.wikipedia.available ? (
          <p>
            Wikipedia’s rivalry summary{headToHead.wikipedia.updated ? `, last updated ${headToHead.wikipedia.updated}` : ""}, counts {pluralise(headToHead.wikipedia.summary_matches, "match")}, with Messi {pluralise(headToHead.wikipedia.summary_messi_wins, "win")}, {pluralise(headToHead.wikipedia.summary_draws, "draw")} and Ronaldo {pluralise(headToHead.wikipedia.summary_ronaldo_wins, "win")}, and {pluralise(headToHead.wikipedia.summary_messi_goals, "goal")} and {pluralise(headToHead.wikipedia.summary_ronaldo_goals, "goal")}.
            {" "}The difference from this ledger is {headToHead.wikipedia.summary_matches == null ? "not stated, because the summary total could not be read" : `${headToHead.wikipedia.summary_matches - headToHead.summary.matches} match${headToHead.wikipedia.summary_matches - headToHead.summary.matches === 1 ? "" : "es"}`}.
            {" "}Wikipedia’s rows include one club friendly. That friendly is not in either performance feed, so it is not given a row or a goal here. {headToHead.wikipedia.note}
            {headToHead.wikipedia.table_dates_one_day_off.length ? ` The row table also lists ${headToHead.wikipedia.table_dates_one_day_off.join(", ")}, one day off a ledger date.` : ""}
          </p>
        ) : (
          <p>The Wikipedia rivalry article could not be read for this build. The meeting count above is only the two feeds.</p>
        )}
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>Non-penalty and per 90</h2>
        <p>{viewStats.definition} Ronaldo: {pluralise(viewStats.players.ronaldo.non_penalty, "non-penalty goal")}, {pluralise(viewStats.players.ronaldo.penalties, "penalty")}, minutes known for {viewStats.players.ronaldo.minutes_known} of {pluralise(viewStats.players.ronaldo.matches, "match")} ({pluralise(viewStats.players.ronaldo.minutes, "minute")}). Messi: {pluralise(viewStats.players.messi.non_penalty, "non-penalty goal")}, {pluralise(viewStats.players.messi.penalties, "penalty")}, minutes known for {viewStats.players.messi.minutes_known} of {pluralise(viewStats.players.messi.matches, "match")} ({pluralise(viewStats.players.messi.minutes, "minute")}).</p>
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>Comparison, race and anatomy</h2>
        <p>{anatomy.definition} Body part named: Ronaldo {anatomy.players.ronaldo.body_named} of {anatomy.players.ronaldo.goals}, Messi {anatomy.players.messi.body_named} of {anatomy.players.messi.goals}. Minute missing: {anatomy.players.ronaldo.minutes_missing} and {anatomy.players.messi.minutes_missing}. {anatomy.box.note}</p>
        <p>The comparison page filters the same top-level matches for both players. The race is the cumulative total by birthday and by match number. Neither page adds a goal that is not in the log.</p>
        <p>{honoursTimeline.note} {honoursTimeline.events.length} award marks are on the timeline. {honoursTimeline.unparsed.length} individual lines had no year the parser could read.</p>
      </div>
      </details>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 28 }}>Published goal totals</h2>
      <div className="table-wrap">
        <table className="ledger-table loose phone-rows">
          <thead><tr><th>Source</th><th>As of</th><th>Ronaldo</th><th>Messi</th></tr></thead>
          <tbody>
            <tr className="ledger-row">
              <td>This ledger, top-level</td><td data-label="As of">{summary.retrieved_on}</td>
              <td data-label="Ronaldo">{summary.players.ronaldo.goals_top_level}</td><td data-label="Messi">{summary.players.messi.goals_top_level}</td>
            </tr>
            {summary.published.goals.map((source) => (
              <tr key={source.id}>
                <td><a className="watch" href={source.url}>{source.label}</a></td>
                <td data-label="As of">{source.as_of}</td>
                <td data-label="Ronaldo">{source.ronaldo ?? "—"}</td>
                <td data-label="Messi">{source.messi ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 36 }}>Published assist totals</h2>
      <div className="table-wrap">
        <table className="ledger-table loose phone-rows">
          <thead><tr><th>Source</th><th>As of</th><th>Ronaldo</th><th>Messi</th></tr></thead>
          <tbody>
            <tr>
              <td>This ledger, top-level feed</td><td data-label="As of">{summary.retrieved_on}</td>
              <td data-label="Ronaldo">{summary.players.ronaldo.assists_top_level}</td><td data-label="Messi">{summary.players.messi.assists_top_level}</td>
            </tr>
            {summary.published.assists.map((source) => (
              <tr key={source.id}>
                <td><a className="watch" href={source.url}>{source.label}</a></td>
                <td data-label="As of">{source.as_of}</td>
                <td data-label="Ronaldo">{source.ronaldo ?? "—"}</td>
                <td data-label="Messi">{source.messi ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="prose">
        {[...summary.published.goals, ...summary.published.assists].map((source) => (
          <p key={source.id}><strong style={{ color: "var(--ivory)", fontWeight: 500 }}>{source.label}.</strong> {source.note}</p>
        ))}
        <h2 className="ledger-title" style={{ fontSize: "2rem" }}>Illustrations</h2>
        <p>The illustrations of Cristiano Ronaldo and Lionel Messi, and the portraits of the other legends, are AI-generated artwork, painted for this ledger. They are not match photographs, and they carry no photo credit.</p>
        <SourceGaps />
        <p>The site is not affiliated with either player, their clubs, Transfermarkt, Wikipedia, RSSSF, or the other publishers named above.</p>
      </div>
    </div>
  );
}
