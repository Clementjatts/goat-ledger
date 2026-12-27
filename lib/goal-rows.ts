// The two goal logs, read once per build worker. Server only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { GoalRow, PlayerKey } from "./goal-stats.ts";

let cache: Record<PlayerKey, GoalRow[]> | null = null;

export function loadGoalRows(): Record<PlayerKey, GoalRow[]> {
  const read = (player: PlayerKey) => JSON.parse(readFileSync(join(process.cwd(), "data/generated", `goals-${player}.json`), "utf8")) as GoalRow[];
  return (cache ??= { ronaldo: read("ronaldo"), messi: read("messi") });
}
