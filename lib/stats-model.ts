// Build-time figures for the game-state split and scoring runs. Server only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { classifyGoal, gameStateSplit, playerRuns, seniorGoals, type AssistRow, type GameStateSplit, type GoalRow, type MatchRow, type PlayerKey, type PlayerRuns } from "./goal-stats.ts";

export type UnknownGoal = { player: PlayerKey; career: number; date: string; opponent: string | null; reason: string };
export type StatsModel = {
  split: Record<PlayerKey, GameStateSplit>;
  unknown: UnknownGoal[];
  runs: Record<PlayerKey, PlayerRuns>;
};

const NATION: Record<PlayerKey, string> = { ronaldo: "Portugal", messi: "Argentina" };
let cache: StatsModel | null = null;

function read<T>(name: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), "data/generated", name), "utf8")) as T;
}

export function loadStatsModel(): StatsModel {
  if (cache) return cache;
  const compare = read<{ players: Record<PlayerKey, MatchRow[]> }>("compare-index.json");
  const split = {} as Record<PlayerKey, GameStateSplit>;
  const runs = {} as Record<PlayerKey, PlayerRuns>;
  const unknown: UnknownGoal[] = [];
  for (const player of ["ronaldo", "messi"] as PlayerKey[]) {
    const goals = read<GoalRow[]>(`goals-${player}.json`);
    const assists = read<AssistRow[]>(`assists-${player}.json`);
    const senior = seniorGoals(goals);
    split[player] = gameStateSplit(senior);
    for (const goal of senior) {
      const state = classifyGoal(goal);
      if (state.state === "unknown") unknown.push({ player, career: goal.career, date: goal.date, opponent: goal.opponent, reason: state.reason ?? "" });
    }
    runs[player] = playerRuns(compare.players[player], goals, assists, NATION[player]);
  }
  cache = { split, unknown, runs };
  return cache;
}
