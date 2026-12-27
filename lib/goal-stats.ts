// Pure helpers behind the goal pages, the game-state split, streaks, the
// scoring calendar and "On this day". No file access here, so the tests and
// the build scripts can share it.

export type PlayerKey = "ronaldo" | "messi";

export type GoalRow = {
  id: string;
  number: number;
  source_order?: number;
  date: string;
  season?: string | null;
  season_id?: number | null;
  team: string;
  opponent: string | null;
  venue: string | null;
  competition: string;
  category?: string;
  scope: string;
  round?: string | null;
  minute: string | null;
  minute_base?: number | null;
  type?: string | null;
  type_simple?: string;
  distance_m?: number | null;
  at_score: string | null;
  final_score: string | null;
  assisted_by?: string | null;
  assist_status?: string;
  match_id?: string | null;
  disputed?: boolean;
};

export type AssistRow = { date: string; team: string; opponent: string | null; scope: string };

export type MatchRow = {
  date: string;
  season?: string;
  category?: string;
  country?: boolean;
  venue?: string | null;
  competition: string | null;
  goals: number;
  assists: number;
  minutes?: number | null;
};

/* ------------------------------------------------------------------ */
/* Career numbering                                                     */
/* ------------------------------------------------------------------ */

export type SeniorGoal = GoalRow & { career: number };

/**
 * Top-level goals in chronological order, numbered 1..N. This is the same
 * order and number the goal ledger shows in its "No." column (top-level
 * scope) and the milestones page uses, so /goal/ronaldo-500/ is the goal the
 * ledger lists as No. 500. New goals append at the end, so IDs stay stable.
 */
export function seniorGoals(rows: GoalRow[]): SeniorGoal[] {
  return rows
    .filter((row) => row.scope === "top_level" && row.date)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.source_order ?? 0) - (b.source_order ?? 0) || a.number - b.number)
    .map((row, index) => ({ ...row, career: index + 1 }));
}

export function goalSlug(player: PlayerKey, career: number): string {
  return `${player}-${career}`;
}

/* ------------------------------------------------------------------ */
/* Scores and game state                                                */
/* ------------------------------------------------------------------ */

export type Score = { home: number; away: number; suffix: string };

export function parseScore(value: string | null | undefined): Score | null {
  const match = String(value ?? "").trim().match(/^(\d+)\s*:\s*(\d+)\s*(.*)$/);
  if (!match) return null;
  return { home: Number(match[1]), away: Number(match[2]), suffix: match[3].trim() };
}

export type GameState = "opener" | "equaliser" | "go_ahead" | "lead_to_two" | "two_plus" | "pull_back" | "unknown";

export const GAME_STATES: GameState[] = ["opener", "equaliser", "go_ahead", "lead_to_two", "two_plus", "pull_back", "unknown"];

export const GAME_STATE_LABEL: Record<GameState, string> = {
  opener: "Opener",
  equaliser: "Equaliser",
  go_ahead: "Go-ahead",
  lead_to_two: "Lead to two",
  two_plus: "Already two up",
  pull_back: "Still behind",
  unknown: "Unknown",
};

export const GAME_STATE_HINT: Record<GameState, string> = {
  opener: "0–0 to 1–0",
  equaliser: "Level after it",
  go_ahead: "Level, not 0–0, to ahead",
  lead_to_two: "One up to two up",
  two_plus: "Scored with a lead of 2+",
  pull_back: "Behind before and after",
  unknown: "Score not usable",
};

export type GoalState = {
  state: GameState;
  /** Player's team first. Null when the state is unknown. */
  before: { own: number; opp: number } | null;
  after: { own: number; opp: number } | null;
  /** Home:away order, as printed on a scoreboard. */
  beforeHomeAway: string | null;
  afterHomeAway: string | null;
  reason: string | null;
};

/**
 * Game state of a goal, from the scoring player's team.
 *
 * What `at_score` means (checked against the data, December 2026):
 * it is the scoreline immediately AFTER the goal, written HOME:AWAY, the
 * same orientation as `final_score`. It is not from the player's side.
 * - Messi, Real Madrid 2–3 Barcelona, 23 Apr 2017 (Barcelona away): his 33'
 *   goal reads "1:1" and his 90'+2 winner reads "2:3".
 * - Ronaldo, Barcelona 1–2 Real Madrid, 21 Apr 2012 (away): his 73' winner
 *   reads "1:2".
 * - Ronaldo, Portugal 3–3 Spain, 15 Jun 2018 (home): 4' "1:0", 44' "2:1",
 *   88' free kick "3:3".
 * Across all 1,928 top-level goals, the player's side of `at_score` is never
 * 0 and rises by one with each of his goals in the same match, with one
 * exception (Messi v Iceland, 10 Jun 2026: "2:0" against a 0:3 final with
 * Argentina away). Rows like that, or with no usable score, are "unknown".
 *
 * So the score before the goal is `at_score` minus one on the player's side.
 */
export function classifyGoal(goal: Pick<GoalRow, "venue" | "at_score" | "final_score">): GoalState {
  const unknown = (reason: string): GoalState => ({ state: "unknown", before: null, after: null, beforeHomeAway: null, afterHomeAway: null, reason });
  if (goal.venue !== "H" && goal.venue !== "A") return unknown("Home or away is not recorded, so the scoring side cannot be read.");
  const at = parseScore(goal.at_score);
  if (!at) return unknown("The score at the time of the goal is not recorded.");
  const home = goal.venue === "H";
  const own = home ? at.home : at.away;
  const opp = home ? at.away : at.home;
  if (own < 1) return unknown("The recorded score gives his team no goal after he scored.");
  const final = parseScore(goal.final_score);
  // A shoot-out score adds kicks, so only check plain and extra-time results.
  if (final && !/pen/i.test(final.suffix)) {
    const finalOwn = home ? final.home : final.away;
    const finalOpp = home ? final.away : final.home;
    if (own > finalOwn || opp > finalOpp) return unknown("The recorded score does not fit the final score.");
  }
  const before = { own: own - 1, opp };
  const after = { own, opp };
  const hb = home ? `${before.own}–${before.opp}` : `${before.opp}–${before.own}`;
  const ha = home ? `${after.own}–${after.opp}` : `${after.opp}–${after.own}`;
  let state: GameState;
  const margin = before.own - before.opp;
  if (before.own === 0 && before.opp === 0) state = "opener";
  else if (after.own === after.opp) state = "equaliser";
  else if (margin === 0) state = "go_ahead";
  else if (margin === 1) state = "lead_to_two";
  else if (margin >= 2) state = "two_plus";
  else state = "pull_back";
  return { state, before, after, beforeHomeAway: hb, afterHomeAway: ha, reason: null };
}

export type GameStateSplit = { total: number; counts: Record<GameState, number> };

export function gameStateSplit(goals: GoalRow[]): GameStateSplit {
  const counts = Object.fromEntries(GAME_STATES.map((state) => [state, 0])) as Record<GameState, number>;
  for (const goal of goals) counts[classifyGoal(goal).state] += 1;
  return { total: goals.length, counts };
}

/* ------------------------------------------------------------------ */
/* Streaks                                                              */
/* ------------------------------------------------------------------ */

export type Run = { length: number; start: number; end: number };
export type RunKind = "scoring" | "drought" | "involvement";

/** Longest run of consecutive rows passing `test`. Ties keep the earlier run. */
export function longestRun<T>(rows: T[], test: (row: T) => boolean): Run | null {
  let best: Run | null = null;
  let start = -1;
  rows.forEach((row, index) => {
    if (test(row)) {
      if (start < 0) start = index;
      const length = index - start + 1;
      if (!best || length > best.length) best = { length, start, end: index };
    } else {
      start = -1;
    }
  });
  return best;
}

/** The run that is still open at the last row, or null. */
export function currentRun<T>(rows: T[], test: (row: T) => boolean): Run | null {
  let start = rows.length;
  while (start > 0 && test(rows[start - 1])) start -= 1;
  if (start === rows.length) return null;
  return { length: rows.length - start, start, end: rows.length - 1 };
}

export const RUN_TESTS: Record<RunKind, (row: MatchRow) => boolean> = {
  scoring: (row) => row.goals > 0,
  drought: (row) => row.goals === 0,
  involvement: (row) => row.goals + row.assists > 0,
};

export function sortMatches(matches: MatchRow[]): MatchRow[] {
  return [...matches].sort((a, b) => a.date.localeCompare(b.date));
}

/* ------------------------------------------------------------------ */
/* Teams for matches                                                    */
/* ------------------------------------------------------------------ */

/**
 * The team for each match. The match index has no team column, so the team
 * comes from a goal or assist logged that day. A match flagged as country is
 * the national team. Any other match takes the club of the nearest logged
 * match in the same season label.
 */
export function teamsForMatches(matches: MatchRow[], goals: GoalRow[], assists: AssistRow[], nation: string): (string | null)[] {
  const byDate = new Map<string, string>();
  for (const row of [...goals, ...assists]) {
    if (row.scope === "top_level" && row.team && !byDate.has(row.date)) byDate.set(row.date, row.team);
  }
  const known = matches.map((match) => (match.country ? nation : byDate.get(match.date) ?? null));
  return matches.map((match, index) => {
    if (known[index]) return known[index];
    let best: string | null = null;
    let bestGap = Infinity;
    matches.forEach((other, j) => {
      const team = known[j];
      if (!team || other.country || other.season !== match.season) return;
      const gap = Math.abs(j - index);
      if (gap < bestGap) {
        bestGap = gap;
        best = team;
      }
    });
    return best;
  });
}

export function opponentsForMatches(matches: MatchRow[], goals: GoalRow[], assists: AssistRow[]): (string | null)[] {
  const byDate = new Map<string, Set<string>>();
  for (const row of [...goals, ...assists]) {
    if (row.scope !== "top_level" || !row.opponent) continue;
    const set = byDate.get(row.date) ?? new Set<string>();
    set.add(row.opponent);
    byDate.set(row.date, set);
  }
  return matches.map((match) => {
    const set = byDate.get(match.date);
    return set && set.size === 1 ? [...set][0] : null;
  });
}

export type RunSummary = {
  kind: RunKind;
  length: number;
  startDate: string;
  endDate: string;
  teams: string[];
  competitions: string[];
  goals: number;
  assists: number;
};

function summarise(kind: RunKind, run: Run, matches: MatchRow[], teams: (string | null)[]): RunSummary {
  const slice = matches.slice(run.start, run.end + 1);
  const teamList = [...new Set(teams.slice(run.start, run.end + 1).filter((t): t is string => Boolean(t)))];
  const competitions = [...new Set(slice.map((row) => row.competition).filter((c): c is string => Boolean(c)))];
  return {
    kind,
    length: run.length,
    startDate: slice[0].date,
    endDate: slice[slice.length - 1].date,
    teams: teamList,
    competitions,
    goals: slice.reduce((sum, row) => sum + row.goals, 0),
    assists: slice.reduce((sum, row) => sum + row.assists, 0),
  };
}

export type PlayerRuns = {
  matches: number;
  longest: Record<RunKind, RunSummary | null>;
  current: Record<RunKind, RunSummary | null>;
};

export function playerRuns(rawMatches: MatchRow[], goals: GoalRow[], assists: AssistRow[], nation: string): PlayerRuns {
  const matches = sortMatches(rawMatches);
  const teams = teamsForMatches(matches, goals, assists, nation);
  const kinds: RunKind[] = ["scoring", "drought", "involvement"];
  const longest = {} as Record<RunKind, RunSummary | null>;
  const current = {} as Record<RunKind, RunSummary | null>;
  for (const kind of kinds) {
    const best = longestRun(matches, RUN_TESTS[kind]);
    longest[kind] = best ? summarise(kind, best, matches, teams) : null;
    const now = currentRun(matches, RUN_TESTS[kind]);
    current[kind] = now ? summarise(kind, now, matches, teams) : null;
  }
  return { matches: matches.length, longest, current };
}

/* ------------------------------------------------------------------ */
/* Scoring calendar                                                     */
/* ------------------------------------------------------------------ */

/** [date, goals, assists, competition index, venue, opponent or null, team index or null] */
export type CalendarCell = [string, number, number, number, string, string | null, number | null];
export type CalendarData = { player: PlayerKey; competitions: string[]; teams: string[]; cells: CalendarCell[] };

export function buildCalendar(player: PlayerKey, rawMatches: MatchRow[], goals: GoalRow[], assists: AssistRow[], nation: string): CalendarData {
  const matches = sortMatches(rawMatches);
  const teams = teamsForMatches(matches, goals, assists, nation);
  const opponents = opponentsForMatches(matches, goals, assists);
  const competitions: string[] = [];
  const teamNames: string[] = [];
  const indexOf = (list: string[], value: string) => {
    let at = list.indexOf(value);
    if (at < 0) {
      list.push(value);
      at = list.length - 1;
    }
    return at;
  };
  const cells = matches.map((match, index): CalendarCell => [
    match.date,
    match.goals,
    match.assists,
    indexOf(competitions, match.competition ?? "Competition not recorded"),
    match.venue === "H" || match.venue === "A" ? match.venue : "",
    opponents[index],
    teams[index] ? indexOf(teamNames, teams[index] as string) : null,
  ]);
  return { player, competitions, teams: teamNames, cells };
}

/** Shade step for a match: 0 for no involvement, then 1, 2, 3 and 4 for 4+. */
export function shadeLevel(goals: number, assists: number): number {
  return Math.min(4, Math.max(0, goals + assists));
}

/* ------------------------------------------------------------------ */
/* On this day                                                          */
/* ------------------------------------------------------------------ */

/** [player, career number, year, opponent, team, competition, minute] */
export type DayGoal = [PlayerKey, number, number, string, string, string, string];
export type DayIndex = Record<string, DayGoal[]>;

/** Month-day ("12-21") to every top-level goal scored on that date, Ronaldo first, then by year. */
export function buildOnThisDay(goals: Record<PlayerKey, GoalRow[]>): DayIndex {
  const index: DayIndex = {};
  for (const player of ["ronaldo", "messi"] as PlayerKey[]) {
    for (const goal of seniorGoals(goals[player])) {
      const key = goal.date.slice(5, 10);
      (index[key] ??= []).push([player, goal.career, Number(goal.date.slice(0, 4)), goal.opponent ?? "", goal.team, goal.competition, goal.minute ?? ""]);
    }
  }
  const order = { ronaldo: 0, messi: 1 };
  for (const key of Object.keys(index)) {
    index[key].sort((a, b) => order[a[0]] - order[b[0]] || a[2] - b[2] || a[1] - b[1]);
  }
  return Object.fromEntries(Object.keys(index).sort().map((key) => [key, index[key]]));
}

/** "12-21" for the given instant in Europe/London, and the London year. */
export function londonDay(now: Date): { key: string; year: number } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { key: `${get("month")}-${get("day")}`, year: Number(get("year")) };
}

/** Goals on this month-day in years before the current one. */
export function goalsOnDay(index: DayIndex, key: string, year: number): DayGoal[] {
  return (index[key] ?? []).filter((row) => row[2] < year);
}

/* ------------------------------------------------------------------ */
/* Milestones                                                           */
/* ------------------------------------------------------------------ */

export type GoalMilestone = { kind: "first" | "century" | "latest" | "team-first"; label: string };

export function ordinal(n: number): string {
  const mod = n % 100;
  if (mod >= 11 && mod <= 13) return `${n}th`;
  const last = n % 10;
  if (last === 1) return `${n}st`;
  if (last === 2) return `${n}nd`;
  if (last === 3) return `${n}rd`;
  return `${n}th`;
}

/** Milestones per career number: first goal, every 100th, the latest, and the first for each team. */
export function goalMilestones(goals: SeniorGoal[]): Map<number, GoalMilestone[]> {
  const map = new Map<number, GoalMilestone[]>();
  const add = (n: number, tag: GoalMilestone) => map.set(n, [...(map.get(n) ?? []), tag]);
  const seen = new Set<string>();
  for (const goal of goals) {
    if (goal.career === 1) add(1, { kind: "first", label: "First career goal" });
    if (goal.career % 100 === 0) add(goal.career, { kind: "century", label: `${ordinal(goal.career)} career goal` });
    if (!seen.has(goal.team)) {
      seen.add(goal.team);
      add(goal.career, { kind: "team-first", label: `First for ${goal.team}` });
    }
  }
  const last = goals[goals.length - 1];
  if (last) add(last.career, { kind: "latest", label: "Latest goal in the ledger" });
  return map;
}
