// League and group points each player's goals were worth. Pure, so the tests can share it.
import { goalSlug, parseScore, seniorGoals, type GoalRow, type PlayerKey } from "./goal-stats.ts";
import { seasonLabel, seasonStart } from "./periods.ts";

export type PointsMatch = {
  date: string;
  team: string;
  opponent: string | null;
  competition: string;
  season: number;
  own: number;
  opp: number;
  goals: number;
  /** Points the team took, less the points it takes without his goals. */
  won: number;
  /** Page of his last goal in the match. */
  slug: string;
};
export type PointsLine = { name: string; points: number; matches: number };
export type PointsSide = {
  points: number;
  /** League and group matches he scored in. */
  scoredIn: number;
  goals: number;
  /** Matches where his goals changed the points. */
  changed: number;
  lossToWin: number;
  drawToWin: number;
  lossToDraw: number;
  matches: PointsMatch[];
  competitions: PointsLine[];
  seasons: PointsLine[];
};

const pointsFor = (own: number, opp: number) => (own > opp ? 3 : own === opp ? 1 : 0);

/** Only league rounds and group games hand out points. Play-offs and cups do not. */
export function countsForPoints(goal: Pick<GoalRow, "category" | "round">): boolean {
  if (goal.round === "Group Stage") return true;
  return goal.category === "domestic_league" && /^\d+$/.test(String(goal.round ?? ""));
}

export function pointsSide(player: PlayerKey, rows: GoalRow[]): PointsSide {
  const byMatch = new Map<string, PointsMatch>();
  for (const goal of seniorGoals(rows)) {
    const final = parseScore(goal.final_score);
    // A shoot-out splits its points its own way, so those games are left out.
    if (!countsForPoints(goal) || !final || /pen/i.test(final.suffix) || (goal.venue !== "H" && goal.venue !== "A")) continue;
    const key = String(goal.match_id ?? goal.date);
    const home = goal.venue === "H";
    const match = byMatch.get(key) ?? {
      date: goal.date,
      team: goal.team,
      opponent: goal.opponent,
      competition: goal.competition,
      season: seasonStart({ date: goal.date, category: goal.category ?? "", competition: goal.competition }),
      own: home ? final.home : final.away,
      opp: home ? final.away : final.home,
      goals: 0,
      won: 0,
      slug: "",
    };
    match.goals += 1;
    match.slug = goalSlug(player, goal.career);
    byMatch.set(key, match);
  }
  const all = [...byMatch.values()];
  for (const match of all) match.won = pointsFor(match.own, match.opp) - pointsFor(match.own - match.goals, match.opp);

  const lines = (nameOf: (match: PointsMatch) => string): PointsLine[] => {
    const map = new Map<string, PointsLine>();
    for (const match of all) {
      const name = nameOf(match);
      const line = map.get(name) ?? { name, points: 0, matches: 0 };
      line.points += match.won;
      if (match.won) line.matches += 1;
      map.set(name, line);
    }
    return [...map.values()];
  };
  const count = (won: number) => all.filter((match) => match.won === won).length;
  return {
    points: all.reduce((sum, match) => sum + match.won, 0),
    scoredIn: all.length,
    goals: all.reduce((sum, match) => sum + match.goals, 0),
    changed: all.filter((match) => match.won > 0).length,
    lossToWin: count(3),
    drawToWin: count(2),
    lossToDraw: count(1),
    matches: all.filter((match) => match.won > 0),
    competitions: lines((match) => match.competition).filter((line) => line.points).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name)),
    seasons: lines((match) => seasonLabel(match.season)),
  };
}
