import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildShareCards, type ShareSources } from "./share-cards.ts";
import { buildThisWeek, type LogRow, type MatchRow, type WeekSources } from "./this-week.ts";

function readJson(root: string, name: string) {
  return JSON.parse(readFileSync(join(root, "data/generated", name), "utf8"));
}

export function loadShareSources(root = process.cwd()): ShareSources {
  return {
    summary: readJson(root, "summary.json"),
    honours: readJson(root, "honours.json"),
    individual: readJson(root, "individual-honours.json"),
    headToHead: readJson(root, "head-to-head.json"),
    road: readJson(root, "road-to-1000.json"),
    viewStats: readJson(root, "view-stats.json"),
  };
}

export function loadWeekSources(root = process.cwd()): WeekSources {
  const summary = readJson(root, "summary.json");
  const road = readJson(root, "road-to-1000.json");
  const compare = readJson(root, "compare-index.json");
  const goalsRonaldo = readJson(root, "goals-ronaldo.json") as LogRow[];
  const goalsMessi = readJson(root, "goals-messi.json") as LogRow[];
  const assistsRonaldo = readJson(root, "assists-ronaldo.json") as LogRow[];
  const assistsMessi = readJson(root, "assists-messi.json") as LogRow[];
  return {
    snapshot: summary.retrieved_on,
    matches: {
      ronaldo: compare.players.ronaldo as MatchRow[],
      messi: compare.players.messi as MatchRow[],
    },
    goals: { ronaldo: goalsRonaldo, messi: goalsMessi },
    assists: { ronaldo: assistsRonaldo, messi: assistsMessi },
    milestones: {
      ronaldo: { remaining: road.players.ronaldo.remaining, target: road.milestone },
      messi: { remaining: road.players.messi.remaining, target: road.milestone },
    },
  };
}

export function loadShareCards(root = process.cwd()) {
  return buildShareCards(loadShareSources(root));
}

export function loadThisWeek(root = process.cwd()) {
  return buildThisWeek(loadWeekSources(root));
}
