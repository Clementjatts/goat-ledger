// The senior match logs, one row per appearance. Server only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PlayerKey } from "./goal-stats.ts";

export type MatchLog = {
  match_id: string;
  date: string;
  team: string;
  opponent: string | null;
  venue: "H" | "A" | "N" | null;
  competition: string;
  competition_id: string;
  category: string;
  round: string | null;
  goals_for: number | null;
  goals_against: number | null;
  extra_time: boolean;
  shootout: boolean;
  kicks_for: number | null;
  kicks_against: number | null;
  started: boolean;
  minutes: number | null;
  captain: boolean;
  goals: number;
  assists: number;
  pens_taken: number;
  pens_scored: number;
  /** Minute of the card, "" when the source gives none, null when there was no card. */
  yellow: string | null;
  second_yellow: string | null;
  red: string | null;
};
export type MatchPlace = { player: PlayerKey; match_id: string; date: string; stadium: string | null; city: string | null; country: string | null; manager: string | null; shirt: string | null; stage: string | null };
export type PenaltyMiss = { player: PlayerKey; match_id: string; n: number; date: string; minute: string | null; outcome: "saved" | "off-target" | "woodwork" | "passed"; source?: string };
export type Shootout = { player: PlayerKey; match_id: string; date: string; score_for: number; score_against: number; kicks_for: number; kicks_against: number; kick: "scored" | "missed" | "scheduled" | "subbed"; taker: number | null; source?: string };

const read = <T,>(name: string) => JSON.parse(readFileSync(join(process.cwd(), "data/generated", name), "utf8")) as T;
let logs: Record<PlayerKey, MatchLog[]> | null = null;
let details: { misses: PenaltyMiss[]; shootouts: Shootout[] } | null = null;

export const loadMatches = () => (logs ??= { ronaldo: read<MatchLog[]>("matches-ronaldo.json"), messi: read<MatchLog[]>("matches-messi.json") });
let places: Map<string, MatchPlace> | null = null;

/** Ground, manager and shirt, by "player|match_id". */
export const loadPlaces = () =>
  (places ??= new Map(read<{ matches: MatchPlace[] }>("match-details.json").matches.map((row) => [`${row.player}|${row.match_id}`, row])));
export const loadPenaltyDetails = () => (details ??= read<{ misses: PenaltyMiss[]; shootouts: Shootout[] }>("penalty-details.json"));

/** Add up matches by name, in the order the names first appear. */
export function groupMatches<T extends string>(matches: MatchLog[], nameOf: (match: MatchLog) => string, sums: Record<T, (match: MatchLog) => number>) {
  const map = new Map<string, { name: string } & Record<T, number>>();
  const keys = Object.keys(sums) as T[];
  for (const match of matches) {
    const name = nameOf(match);
    const row = map.get(name) ?? ({ name, ...Object.fromEntries(keys.map((key) => [key, 0])) } as { name: string } & Record<T, number>);
    for (const key of keys) (row[key] as number) += sums[key](match);
    map.set(name, row);
  }
  return [...map.values()];
}
