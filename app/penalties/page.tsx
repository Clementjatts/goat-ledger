import type { Metadata } from "next";
import { DuelTable } from "@/components/DuelTable";
import { MatchList, matchScore, type MatchItem } from "@/components/MatchList";
import { MethodNote } from "@/components/MethodNote";
import { StatLines } from "@/components/StatLines";
import { PLAYER_META, PLAYER_ORDER, type PlayerId } from "@/lib/data";
import { int, pluralise } from "@/lib/format";
import { groupMatches, loadMatches, loadPenaltyDetails, type MatchLog } from "@/lib/matches";
import { seasonLabel, seasonStart } from "@/lib/periods";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

const description = "Every penalty Messi and Ronaldo have taken: conversion rate, every miss and how it was missed, and what they did in each shoot-out.";

export const metadata: Metadata = {
  title: "Penalties: scored, missed and shoot-outs",
  description,
  alternates: { canonical: "/penalties/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/penalties/`, description },
};

const OUTCOME = { saved: "Saved", "off-target": "Off target", woodwork: "Woodwork", passed: "Passed" };
const KICK = {
  scored: { tag: "Scored", tone: "good" },
  missed: { tag: "Missed", tone: "bad" },
  scheduled: { tag: "No kick", tone: undefined },
  subbed: { tag: "Taken off", tone: undefined },
} as const;

const percent = (scored: number, taken: number) => `${((scored / taken) * 100).toFixed(1)}%`;

function build(player: PlayerId) {
  const matches = loadMatches()[player];
  const byId = new Map(matches.map((match) => [match.match_id, match]));
  const details = loadPenaltyDetails();
  const misses = details.misses.filter((miss) => miss.player === player);
  const with_ = matches.filter((match) => match.pens_taken > 0);
  const taken = with_.reduce((sum, match) => sum + match.pens_taken, 0);
  const scored = with_.reduce((sum, match) => sum + match.pens_scored, 0);
  const split = (nameOf: (match: MatchLog) => string) =>
    groupMatches(with_, nameOf, { scored: (match) => match.pens_scored, taken: (match) => match.pens_taken });
  const missItems: MatchItem[] = with_.flatMap((match) => {
    const own = misses.filter((miss) => miss.match_id === match.match_id);
    return Array.from({ length: match.pens_taken - match.pens_scored }, (_, at) => ({
      match,
      key: `${match.match_id}-${at}`,
      tag: own[at] ? OUTCOME[own[at].outcome] : "Missed",
      tone: "bad" as const,
      side: own[at]?.minute ?? undefined,
      note: own[at]?.outcome === "passed" ? "Rolled to Luis Suárez, who scored" : undefined,
    }));
  });
  const shootouts = matches.filter((match) => match.shootout);
  const kicks = details.shootouts.filter((row) => row.player === player && byId.has(row.match_id));
  const shootoutItems: MatchItem[] = shootouts.map((match) => {
    const kick = kicks.find((row) => row.match_id === match.match_id);
    const won = kick ? kick.kicks_for > kick.kicks_against : null;
    return {
      match,
      key: match.match_id,
      tag: kick ? KICK[kick.kick].tag : "Not listed",
      tone: kick ? KICK[kick.kick].tone : undefined,
      side: kick?.taker && kick.kick !== "scheduled" ? `Kick ${kick.taker}` : undefined,
      note: kick ? `${won ? "Won" : "Lost"} ${kick.kicks_for}–${kick.kicks_against} after ${matchScore(match)}` : undefined,
    };
  });
  const missed = (outcome: keyof typeof OUTCOME) => misses.filter((miss) => miss.outcome === outcome).length;
  return {
    taken,
    scored,
    missed,
    missItems,
    shootoutItems,
    shootouts: shootouts.length,
    shootoutsWon: kicks.filter((row) => row.kicks_for > row.kicks_against).length,
    kicksTaken: kicks.filter((row) => row.kick === "scored" || row.kick === "missed").length,
    kicksScored: kicks.filter((row) => row.kick === "scored").length,
    competitions: split((match) => match.competition).sort((a, b) => b.taken - a.taken || a.name.localeCompare(b.name)),
    seasons: split((match) => seasonLabel(seasonStart(match))),
  };
}

export default function Page() {
  const sides = { ronaldo: build("ronaldo"), messi: build("messi") };
  type Side = typeof sides.messi;
  const line = (label: string, pick: (side: Side) => number, more = {}) => ({ label, ronaldo: pick(sides.ronaldo), messi: pick(sides.messi), ...more });
  return (
    <div className="frame page period-page">
      <p className="kicker">Goals</p>
      <div className="section-head"><h1>Penalties.</h1></div>
      <p className="lede">Every penalty taken in a match, every miss, and every shoot-out.</p>
      <DuelTable
        caption="Penalties, Ronaldo and Messi"
        lines={[
          line("Scored", (side) => side.scored),
          line("Taken", (side) => side.taken, { neutral: true }),
          line("Conversion", (side) => (side.scored / side.taken) * 100, { show: (value: number) => `${value.toFixed(1)}%` }),
          line("Missed", (side) => side.taken - side.scored, { lowWins: true }),
          line("Saved", (side) => side.missed("saved"), { neutral: true }),
          line("Off target", (side) => side.missed("off-target"), { neutral: true }),
          line("Hit the woodwork", (side) => side.missed("woodwork"), { neutral: true }),
        ]}
      />
      <h2 className="period-list-head stat-head">Shoot-outs</h2>
      <DuelTable
        caption="Shoot-outs, Ronaldo and Messi"
        lines={[
          line("Shoot-outs", (side) => side.shootouts, { neutral: true }),
          line("Won by his team", (side) => side.shootoutsWon),
          line("Kicks he took", (side) => side.kicksTaken, { neutral: true }),
          line("Kicks he scored", (side) => side.kicksScored),
        ]}
      />
      <div className="period-sides">
        {PLAYER_ORDER.map((player) => {
          const side = sides[player];
          const name = PLAYER_META[player].short;
          return (
            <section key={player} className={`dash-card ${player} period-side`} aria-label={name}>
              <h2 className={`name-${player}`}>{name}</h2>
              <p className="period-teams">{int(side.scored)} from {pluralise(side.taken, "penalty")}, {percent(side.scored, side.taken)}</p>
              <StatLines
                caption={`${name} penalties by competition`}
                head={["Competition", "Taken", "Scored"]}
                rows={side.competitions.map((row) => [row.name, row.taken, row.scored])}
              />
              <details className="period-goals"><summary>By season</summary>
                <StatLines caption={`${name} penalties by season`} head={["Season", "Taken", "Scored"]} rows={side.seasons.map((row) => [row.name, row.taken, row.scored])} />
              </details>
              <details className="period-goals"><summary>All {side.missItems.length} misses</summary><MatchList player={player} items={side.missItems} /></details>
              <details className="period-goals"><summary>All {side.shootoutItems.length} shoot-outs</summary><MatchList player={player} items={side.shootoutItems} /></details>
            </section>
          );
        })}
      </div>
      <p className="stat-note distance-credit">How each penalty was missed, and shoot-out kicks: <a href="https://www.messivsronaldo.app/">messivsronaldo.app</a>. Attempts and goals: Transfermarkt.</p>
      <MethodNote>Senior matches only. Penalties taken in a match and kicks in a shoot-out are counted apart, and shoot-out kicks are never goals. A penalty saved and scored from the rebound is still a miss. Messi’s penalty against Celta de Vigo in February 2016, rolled sideways for Luis Suárez, counts as taken and not scored, which is how Transfermarkt lists it. Where no minute is shown, the source gives none. “No kick” in a shoot-out means it ended before his turn or he was not among the takers.</MethodNote>
    </div>
  );
}
