// Minutes and calendar dates each player has scored on. Pure, so the tests can share it.
import { goalSlug, seniorGoals, type GoalRow, type PlayerKey } from "./goal-stats.ts";

/** [goal page, date, opponent, minute] */
export type BingoGoal = [string, string, string, string];
export type BingoSide = {
  /** "1" to "90", then "45+", "90+" and "91" to "120". */
  minutes: Record<string, BingoGoal[]>;
  /** "MM-DD" */
  days: Record<string, BingoGoal[]>;
};

export const REGULAR_MINUTES = Array.from({ length: 90 }, (_, index) => String(index + 1));
export const EXTRA_MINUTES = Array.from({ length: 30 }, (_, index) => String(index + 91));
export const ADDED_TIME = ["45+", "90+"];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const two = (value: number) => String(value).padStart(2, "0");
/** All 366 dates by month, 29 February included. */
export const MONTH_DAYS = DAYS_IN.map((days, month) => Array.from({ length: days }, (_, day) => `${two(month + 1)}-${two(day + 1)}`));

/** "34'" is 34. "90'+5" is 90+. Added time in extra time goes with 105 or 120. */
export function minuteCell(minute: string | null | undefined): string | null {
  const match = /^(\d+)'?(\+)?/.exec(minute ?? "");
  if (!match) return null;
  const base = Number(match[1]);
  if (base < 1 || base > 120) return null;
  if (match[2] && (base === 45 || base === 90)) return `${base}+`;
  return String(base);
}

export function bingoSide(player: PlayerKey, rows: GoalRow[]): BingoSide {
  const side: BingoSide = { minutes: {}, days: {} };
  for (const goal of seniorGoals(rows)) {
    const entry: BingoGoal = [goalSlug(player, goal.career), goal.date, goal.opponent ?? "Opponent not recorded", goal.minute ?? "—"];
    const cell = minuteCell(goal.minute);
    if (cell) (side.minutes[cell] ??= []).push(entry);
    (side.days[goal.date.slice(5)] ??= []).push(entry);
  }
  return side;
}
