import type { Metadata } from "next";
import Link from "next/link";
import { DuelTable } from "@/components/DuelTable";
import { MethodNote } from "@/components/MethodNote";
import { PagedList } from "@/components/PagedList";
import { PLAYER_META, PLAYER_ORDER } from "@/lib/data";
import { int, num, prettyDate } from "@/lib/format";
import { loadGoalRows } from "@/lib/goal-rows";
import { pointsSide, type PointsLine, type PointsMatch } from "@/lib/points";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

const description = "How many league and group points Messi’s and Ronaldo’s goals were worth: take the goals away and see what each result becomes.";

export const metadata: Metadata = {
  title: "Points won by Messi and Ronaldo goals",
  description,
  alternates: { canonical: "/points-won/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/points-won/`, description },
};

const result = (own: number, opp: number) => (own > opp ? "win" : own === opp ? "draw" : "loss");

function Lines({ caption, first, lines }: { caption: string; first: string; lines: PointsLine[] }) {
  return (
    <table className="period-comps">
      <caption className="sr-only">{caption}</caption>
      <thead><tr><th scope="col">{first}</th><th scope="col">Games changed</th><th scope="col">Points</th></tr></thead>
      <tbody>{lines.map((line) => <tr key={line.name}><th scope="row">{line.name}</th><td>{int(line.matches)}</td><td><b>{int(line.points)}</b></td></tr>)}</tbody>
    </table>
  );
}

function Matches({ matches }: { matches: PointsMatch[] }) {
  return (
    <PagedList className="goal-links" label="Game pages" items={[...matches].reverse().map((match) => (
        <li key={match.slug}>
          <Link href={path(`/goal/${match.slug}`)} prefetch={false}>
            <span className="points-won-n">+{match.won}</span>
            <span className="period-goal-main">
              <b>{match.opponent ?? "Opponent not recorded"}</b>
              <small>{prettyDate(match.date)} · {match.competition}</small>
            </span>
            <span className="period-goal-min">{match.own}–{match.opp}<small>{result(match.own - match.goals, match.opp)} without</small></span>
          </Link>
        </li>
      ))} />
  );
}

export default function Page() {
  const rows = loadGoalRows();
  const sides = { ronaldo: pointsSide("ronaldo", rows.ronaldo), messi: pointsSide("messi", rows.messi) };
  const line = (label: string, pick: (side: typeof sides.messi) => number, more = {}) => ({ label, ronaldo: pick(sides.ronaldo), messi: pick(sides.messi), ...more });
  return (
    <div className="frame page period-page">
      <p className="kicker">Goals</p>
      <div className="section-head"><h1>Points won.</h1></div>
      <p className="lede">Take his goals off the final score of every league and group game. The points his team would have dropped are the points he won.</p>
      <DuelTable
        caption="Points won by Ronaldo and Messi"
        lines={[
          line("Points won", (side) => side.points),
          line("Games he changed", (side) => side.changed),
          line("Loss into a win", (side) => side.lossToWin),
          line("Draw into a win", (side) => side.drawToWin),
          line("Loss into a draw", (side) => side.lossToDraw),
          line("Points per game he scored in", (side) => side.points / side.scoredIn, { show: (value: number) => num(value) }),
          line("League and group goals", (side) => side.goals, { neutral: true }),
        ]}
      />
      <div className="period-sides">
        {PLAYER_ORDER.map((player) => {
          const side = sides[player];
          const name = PLAYER_META[player].short;
          return (
            <section key={player} className={`dash-card ${player} period-side`} aria-label={name}>
              <h2 className={`name-${player}`}>{name}</h2>
              <p className="period-teams">His goals changed the points in {int(side.changed)} of the {int(side.scoredIn)} league and group games he scored in.</p>
              <Lines caption={`${name} by competition`} first="Competition" lines={side.competitions} />
              <details className="period-goals"><summary>By season</summary><Lines caption={`${name} by season`} first="Season" lines={side.seasons} /></details>
              <details className="period-goals"><summary>All {int(side.matches.length)} games</summary><Matches matches={side.matches} /></details>
            </section>
          );
        })}
      </div>
      <MethodNote>A win is 3 points and a draw is 1. League rounds, group games and qualifying groups count. Cups, knockout ties, play-offs, friendlies and games settled by a shoot-out do not. All of his goals in a game are removed together, penalties included, and nothing else about the game is changed. That is arithmetic on the final score, not a claim about how the game would have gone. Assists are not counted. Seasons run from 1 July to 30 June, as on the season pages. Scores are Transfermarkt’s.</MethodNote>
    </div>
  );
}
