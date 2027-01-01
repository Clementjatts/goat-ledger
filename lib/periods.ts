// Build-time model for the season and calendar-year pages. Server only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { goalSlug, seniorGoals, type GoalRow, type PlayerKey } from "./goal-stats.ts";

type Match = {
  date: string;
  category: string;
  country: boolean;
  competition: string;
  goals: number;
  non_penalty: number;
  assists: number;
  minutes: number | null;
};

export type Totals = {
  matches: number;
  minutes: number;
  goals: number;
  penalties: number;
  assists: number;
  braces: number;
  hatTricks: number;
};
export type CompetitionLine = { name: string; matches: number; goals: number; assists: number };
export type PeriodGoal = { slug: string; career: number; date: string; opponent: string | null; competition: string; minute: string | null; penalty: boolean };
export type PeriodSide = Totals & { club: Totals; country: Totals; teams: string[]; competitions: CompetitionLine[]; goalList: PeriodGoal[] };
export type PeriodKind = "season" | "year";
export type Period = { kind: PeriodKind; label: string; slug: string; sides: Record<PlayerKey, PeriodSide> };

export const PERIOD_PLAYERS: PlayerKey[] = ["ronaldo", "messi"];

export const SEASON_RULE =
  "A season here runs from 1 July to 30 June. Two exceptions keep matches with the season they belong to: a World Cup, Euro, Copa América or Club World Cup that runs into July stays with the season just ended, and club matches played in July and August 2020 stay in 2019/20, which finished late. MLS plays from February to December, so one MLS campaign covers two of these seasons. The goal and assist logs use the same seasons. The season filter on the Compare page uses Transfermarkt’s own labels, so its counts can differ.";

/** Start year of the season a match belongs to. See SEASON_RULE. */
export function seasonStart(match: { date: string; category: string; competition: string }): number {
  const year = Number(match.date.slice(0, 4));
  const month = Number(match.date.slice(5, 7));
  if (month < 7) return year - 1;
  const national = match.category.startsWith("international");
  if (month === 7 && (match.category === "international_tournament" || match.competition === "FIFA Club World Cup")) return year - 1;
  if (year === 2020 && month <= 8 && !national) return year - 1;
  return year;
}

export const seasonLabel = (start: number) => `${start}/${String((start + 1) % 100).padStart(2, "0")}`;
export const periodPath = (period: Pick<Period, "kind" | "slug">) => `/${period.kind}/${period.slug}`;

const empty = (): Totals => ({ matches: 0, minutes: 0, goals: 0, penalties: 0, assists: 0, braces: 0, hatTricks: 0 });

function add(total: Totals, match: Match) {
  total.matches += 1;
  total.minutes += match.minutes ?? 0;
  total.goals += match.goals;
  total.penalties += match.goals - match.non_penalty;
  total.assists += match.assists;
  if (match.goals === 2) total.braces += 1;
  if (match.goals >= 3) total.hatTricks += 1;
}

function read<T>(name: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), "data/generated", name), "utf8")) as T;
}

let cache: Record<PeriodKind, Period[]> | null = null;

export function loadPeriods(): Record<PeriodKind, Period[]> {
  if (cache) return cache;
  const matches = read<{ players: Record<PlayerKey, Match[]> }>("compare-index.json").players;
  const goals = {
    ronaldo: seniorGoals(read<GoalRow[]>("goals-ronaldo.json")),
    messi: seniorGoals(read<GoalRow[]>("goals-messi.json")),
  };

  const build = (kind: PeriodKind): Period[] => {
    const startOf = (row: { date: string; category: string; competition: string }) =>
      (kind === "year" ? Number(row.date.slice(0, 4)) : seasonStart(row));
    const starts = new Set(PERIOD_PLAYERS.flatMap((player) => matches[player].map(startOf)));
    return [...starts].sort((a, b) => a - b).map((start) => {
      const label = kind === "year" ? String(start) : seasonLabel(start);
      const side = (player: PlayerKey): PeriodSide => {
        const total = empty();
        const club = empty();
        const country = empty();
        const competitions = new Map<string, CompetitionLine>();
        for (const match of matches[player]) {
          if (startOf(match) !== start) continue;
          add(total, match);
          add(match.country ? country : club, match);
          const line = competitions.get(match.competition) ?? { name: match.competition, matches: 0, goals: 0, assists: 0 };
          line.matches += 1;
          line.goals += match.goals;
          line.assists += match.assists;
          competitions.set(match.competition, line);
        }
        const own = goals[player].filter((goal) => startOf(goal as unknown as Match) === start);
        return {
          ...total,
          club,
          country,
          teams: [...new Set(own.map((goal) => goal.team))],
          competitions: [...competitions.values()].sort((a, b) => b.goals - a.goals || b.matches - a.matches || a.name.localeCompare(b.name)),
          goalList: own.map((goal) => ({
            slug: goalSlug(player, goal.career),
            career: goal.career,
            date: goal.date,
            opponent: goal.opponent,
            competition: goal.competition,
            minute: goal.minute ?? null,
            penalty: goal.type_simple === "penalty",
          })),
        };
      };
      return { kind, label, slug: label.replace("/", "-"), sides: { ronaldo: side("ronaldo"), messi: side("messi") } };
    });
  };
  cache = { season: build("season"), year: build("year") };
  return cache;
}
