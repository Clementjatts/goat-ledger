import type { Metadata } from "next";
import { DuelTable } from "@/components/DuelTable";
import { MatchList, type MatchItem } from "@/components/MatchList";
import { MethodNote } from "@/components/MethodNote";
import { StatLines } from "@/components/StatLines";
import { PLAYER_META, PLAYER_ORDER, type PlayerId } from "@/lib/data";
import { int, num, pluralise } from "@/lib/format";
import { groupMatches, loadMatches, type MatchLog } from "@/lib/matches";
import { seasonLabel, seasonStart } from "@/lib/periods";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

const description = "Yellow and red cards for Messi and Ronaldo in every senior match, by competition and season, with every sending-off listed.";

export const metadata: Metadata = {
  title: "Yellow and red cards",
  description,
  alternates: { canonical: "/discipline/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/discipline/`, description },
};

const has = (card: string | null) => (card === null ? 0 : 1);
const sentOff = (match: MatchLog) => has(match.red) + has(match.second_yellow);

function build(player: PlayerId) {
  const matches = loadMatches()[player];
  const sum = (pick: (match: MatchLog) => number) => matches.reduce((total, match) => total + pick(match), 0);
  const split = (nameOf: (match: MatchLog) => string) =>
    groupMatches(matches, nameOf, { matches: () => 1, yellow: (match) => has(match.yellow), red: sentOff }).filter((row) => row.yellow || row.red);
  const offs: MatchItem[] = matches.filter(sentOff).map((match) => ({
    match,
    key: match.match_id,
    tag: match.red === null ? "Second yellow" : "Red",
    tone: "red",
    side: (match.red ?? match.second_yellow) || undefined,
  }));
  const yellows: MatchItem[] = matches.filter((match) => match.yellow !== null).map((match) => ({
    match, key: match.match_id, tag: "Yellow", tone: "yellow", side: match.yellow || undefined,
  }));
  return {
    matches: matches.length,
    yellow: sum((match) => has(match.yellow)),
    second: sum((match) => has(match.second_yellow)),
    red: sum((match) => has(match.red)),
    offs,
    yellows,
    competitions: split((match) => match.competition).sort((a, b) => b.yellow - a.yellow || b.red - a.red || a.name.localeCompare(b.name)),
    seasons: split((match) => seasonLabel(seasonStart(match))),
  };
}

export default function Page() {
  const sides = { ronaldo: build("ronaldo"), messi: build("messi") };
  type Side = typeof sides.messi;
  const line = (label: string, pick: (side: Side) => number, more = {}) => ({ label, ronaldo: pick(sides.ronaldo), messi: pick(sides.messi), lowWins: true, ...more });
  const rows = (list: Side["seasons"]) => list.map((row) => [row.name, row.matches, row.yellow, row.red]);
  return (
    <div className="frame page period-page">
      <p className="kicker">Matches</p>
      <div className="section-head"><h1>Yellow and red cards.</h1></div>
      <p className="lede">Bookings and sendings-off in every senior match. Fewer is better here, so the longer bar has fewer cards.</p>
      <DuelTable
        caption="Cards, Ronaldo and Messi"
        lines={[
          line("Yellow cards", (side) => side.yellow),
          line("Straight reds", (side) => side.red),
          // Messi has none, so a "fewer is longer" bar has nothing to divide by.
          line("Sent off for two yellows", (side) => side.second, { neutral: true, lowWins: false }),
          line("Times sent off", (side) => side.red + side.second),
          line("Matches per yellow card", (side) => side.matches / side.yellow, { lowWins: false, show: (value: number) => num(value, 1) }),
          line("Matches", (side) => side.matches, { neutral: true, lowWins: false }),
        ]}
      />
      <div className="period-sides">
        {PLAYER_ORDER.map((player) => {
          const side = sides[player];
          const name = PLAYER_META[player].short;
          return (
            <section key={player} className={`dash-card ${player} period-side`} aria-label={name}>
              <h2 className={`name-${player}`}>{name}</h2>
              <p className="period-teams">Sent off {pluralise(side.offs.length, "time")} in {pluralise(side.matches, "match")}</p>
              <MatchList player={player} items={side.offs} />
              <details className="period-goals"><summary>By competition</summary>
                <StatLines caption={`${name} cards by competition`} head={["Competition", "Matches", "Yellow", "Sent off"]} rows={rows(side.competitions)} />
              </details>
              <details className="period-goals"><summary>By season</summary>
                <StatLines caption={`${name} cards by season`} head={["Season", "Matches", "Yellow", "Sent off"]} rows={rows(side.seasons)} />
              </details>
              <details className="period-goals"><summary>All {int(side.yellows.length)} yellow cards</summary><MatchList player={player} items={side.yellows} /></details>
            </section>
          );
        })}
      </div>
      <MethodNote>Senior matches only, from Transfermarkt’s match records. Other sources can differ by a few cards, Ronaldo’s yellows above all. A sending-off for two yellows counts once as a sending-off, and only the first of the two is in the yellow-card total. A red card shown after an earlier yellow counts as one of each. Cards that were later rescinded, and bans, are not covered.</MethodNote>
    </div>
  );
}
