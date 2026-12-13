import { longDate, pluralise, prettyDate, signedPlural } from "./format.ts";
import type { PlayerId } from "./share-cards.ts";

export const WEEK_LENGTH = 7;
export const NO_MATCH_THIS_WEEK = "No match in the last 7 days.";
export const OPPONENT_MISSING = "Opponent not recorded in the goal or assist log.";
export const OPPONENT_CONFLICT = "The goal and assist logs name more than one opponent on this date.";

export type LogRow = { date: string; opponent: string | null; scope?: string };
export type MatchRow = {
  date: string;
  competition: string | null;
  venue: string | null;
  goals: number;
  assists: number;
};

export type WeekSources = {
  snapshot: string;
  matches: Record<PlayerId, MatchRow[]>;
  goals: Record<PlayerId, LogRow[]>;
  assists: Record<PlayerId, LogRow[]>;
  milestones: Record<PlayerId, { remaining: number; target: number }>;
};

export type WeekMatch = {
  date: string;
  dateLabel: string;
  opponent: string | null;
  opponentNote: string | null;
  competition: string | null;
  venue: string | null;
  goals: number;
  assists: number;
  goalsLabel: string;
  assistsLabel: string;
};

export type PlayerWeek = {
  player: PlayerId;
  inLastSevenDays: boolean;
  fallback: string | null;
  matches: WeekMatch[];
  delta: { goals: number; assists: number; appearances: number };
  deltaLabels: { goals: string; assists: string; appearances: string };
  milestone: string;
};

export type ThisWeek = {
  snapshot: string;
  stamp: string;
  windowStart: string;
  windowEnd: string;
  players: Record<PlayerId, PlayerWeek>;
};

/** Seven calendar dates ending on the data snapshot. Not the viewer's clock. */
export function weekWindow(snapshot: string): { start: string; end: string } {
  const [year, month, day] = snapshot.split("-").map(Number);
  if (!year || !month || !day) throw new Error(`Bad snapshot date: ${snapshot}`);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() - (WEEK_LENGTH - 1));
  return { start: date.toISOString().slice(0, 10), end: snapshot };
}

export function milestonePhrase(remaining: number, target: number): string {
  return `${remaining.toLocaleString("en-GB")} to ${target.toLocaleString("en-GB")}`;
}

function venueLabel(venue: string | null): string | null {
  if (venue === "H" || venue === "home") return "Home";
  if (venue === "A" || venue === "away") return "Away";
  return null;
}

function namesOn(rows: LogRow[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const row of rows) {
    if (row.scope && row.scope !== "top_level") continue;
    if (!row.opponent) continue;
    const set = map.get(row.date) ?? new Set<string>();
    set.add(row.opponent);
    map.set(row.date, set);
  }
  return map;
}

function opponentFor(date: string, goals: Map<string, Set<string>>, assists: Map<string, Set<string>>): { opponent: string | null; note: string | null } {
  const names = new Set<string>([...(goals.get(date) ?? []), ...(assists.get(date) ?? [])]);
  if (names.size === 1) return { opponent: [...names][0], note: null };
  if (names.size === 0) return { opponent: null, note: OPPONENT_MISSING };
  return { opponent: null, note: OPPONENT_CONFLICT };
}

function toMatch(row: MatchRow, goals: Map<string, Set<string>>, assists: Map<string, Set<string>>): WeekMatch {
  const opponent = opponentFor(row.date, goals, assists);
  return {
    date: row.date,
    dateLabel: prettyDate(row.date),
    opponent: opponent.opponent,
    opponentNote: opponent.note,
    competition: row.competition,
    venue: venueLabel(row.venue),
    goals: row.goals,
    assists: row.assists,
    goalsLabel: pluralise(row.goals, "goal"),
    assistsLabel: pluralise(row.assists, "assist"),
  };
}

function playerWeek(player: PlayerId, sources: WeekSources, window: { start: string; end: string }): PlayerWeek {
  const rows = [...sources.matches[player]].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const inWindow = rows.filter((row) => row.date >= window.start && row.date <= window.end);
  const shown = inWindow.length > 0 ? inWindow : rows.slice(-1);
  const goalNames = namesOn(sources.goals[player]);
  const assistNames = namesOn(sources.assists[player]);
  const delta = {
    goals: inWindow.reduce((sum, row) => sum + row.goals, 0),
    assists: inWindow.reduce((sum, row) => sum + row.assists, 0),
    appearances: inWindow.length,
  };
  const milestone = sources.milestones[player];
  return {
    player,
    inLastSevenDays: inWindow.length > 0,
    fallback: inWindow.length > 0 ? null : NO_MATCH_THIS_WEEK,
    matches: shown.map((row) => toMatch(row, goalNames, assistNames)),
    delta,
    deltaLabels: {
      goals: signedPlural(delta.goals, "goal"),
      assists: signedPlural(delta.assists, "assist"),
      appearances: signedPlural(delta.appearances, "appearance"),
    },
    milestone: milestonePhrase(milestone.remaining, milestone.target),
  };
}

export function buildThisWeek(sources: WeekSources): ThisWeek {
  const window = weekWindow(sources.snapshot);
  return {
    snapshot: sources.snapshot,
    stamp: `Data as of ${longDate(sources.snapshot)}`,
    windowStart: window.start,
    windowEnd: window.end,
    players: {
      ronaldo: playerWeek("ronaldo", sources, window),
      messi: playerWeek("messi", sources, window),
    },
  };
}
