import summaryJson from "@/data/generated/summary.json";
import { longDate } from "@/lib/format";

// Sentences that compare this ledger with published totals. Every number
// and date comes from summary.json, so a data refresh cannot leave the copy
// contradicting the figures beside it.

type Pair = { messi: number | null; ronaldo: number | null; as_of: string; id: string };

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

function count(value: number): string {
  return NUMBER_WORDS[value] ?? value.toLocaleString("en-GB");
}

/** "matches it" when equal, otherwise "is one above its 988". */
export function relation(value: number, reference: number): string {
  const diff = value - reference;
  if (diff === 0) return "matches it";
  return `is ${count(Math.abs(diff))} ${diff > 0 ? "above" : "below"} its ${reference.toLocaleString("en-GB")}`;
}

function published(kind: "goals" | "assists" | "appearances", id: string): Pair {
  const row = (summaryJson.published[kind] as Pair[]).find((entry) => entry.id === id);
  if (!row) throw new Error(`Missing published ${kind} source ${id}`);
  return row;
}

export const wikipediaGoals = published("goals", "wikipedia_toplevel");
export const wikipediaAssists = published("assists", "wikipedia_goatnumbers");
export const publishedAppearances = published("appearances", "goatnumbers_appearances");

const players = summaryJson.players;

/** Home page note for the ledger source. */
export function ledgerGoalNote(): string {
  const ref = wikipediaGoals;
  return `Top-level senior matches, set against the Wikipedia list of ${longDate(ref.as_of)}. Messi’s ${players.messi.goals_top_level} ${relation(players.messi.goals_top_level, ref.messi ?? 0)} and Ronaldo’s ${players.ronaldo.goals_top_level} ${relation(players.ronaldo.goals_top_level, ref.ronaldo ?? 0)}. The rows are the goal log.`;
}

/** Home page sentence on compiled assists. */
export function compiledAssistsLine(): string {
  const ref = wikipediaAssists;
  return `Wikipedia’s compiled assists, via goatnumbers on ${longDate(ref.as_of)}, are ${ref.ronaldo} and ${ref.messi}.`;
}

const BUCKETS = [
  ["domestic_league", "league"],
  ["domestic_cup", "cup"],
  ["continental", "continental"],
] as const;

function series(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Sources page: how each club bucket compares with the Wikipedia list. */
export function clubBucketLine(): string {
  const buckets = (wikipediaGoals as Pair & { club_buckets: Record<"messi" | "ronaldo", Record<string, number>> }).club_buckets;
  const differs: string[] = [];
  const matches: string[] = [];
  for (const player of ["ronaldo", "messi"] as const) {
    const name = player === "ronaldo" ? "Ronaldo" : "Messi";
    const same: string[] = [];
    for (const [key, label] of BUCKETS) {
      const ours = players[player].goals_by_category[key];
      const theirs = buckets[player][key];
      if (ours === theirs) same.push(`${ours} ${label}`);
      else differs.push(`${name}’s ${label} goals are ${ours}, which ${relation(ours, theirs).replace(" its ", " that list’s ")}.`);
    }
    if (same.length) matches.push(`${name} ${series(same)}`);
  }
  const lead = differs.length ? "The other club buckets match that list" : "Every club bucket matches that list";
  return [...differs, matches.length ? `${lead}: ${matches.join("; ")}.` : ""].filter(Boolean).join(" ");
}

/** Sources page: appearances against the published pair. */
export function appearancesLine(): string {
  const ref = publishedAppearances;
  const messi = players.messi.appearances_top_level;
  const ronaldo = players.ronaldo.appearances_top_level;
  return `Against the ${longDate(ref.as_of)} figures cited by goatnumbers, Messi’s ${messi.toLocaleString("en-GB")} ${relation(messi, ref.messi ?? 0)} and Ronaldo’s ${ronaldo.toLocaleString("en-GB")} ${relation(ronaldo, ref.ronaldo ?? 0)}.`;
}
