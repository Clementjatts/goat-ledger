// Build-time model for /goal/<player>-<n>/ pages and their share images.
// Reads the generated logs from disk, so it only runs on the server or in
// build scripts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  classifyGoal,
  GAME_STATE_LABEL,
  goalMilestones,
  goalSlug,
  seniorGoals,
  type GameState,
  type GoalMilestone,
  type GoalRow,
  type GoalState,
  type PlayerKey,
  type SeniorGoal,
} from "./goal-stats.ts";

export type GoalVideo = {
  url: string;
  label: string | null;
  chip: string | null;
  tier: number | null;
  tierLabel: string | null;
  title: string | null;
  evidence: string | null;
  accessNote: string | null;
};

export type GoalPage = {
  player: PlayerKey;
  slug: string;
  career: number;
  total: number;
  date: string;
  season: string | null;
  seasonIndex: number;
  seasonTotal: number;
  team: string;
  opponent: string | null;
  venue: "H" | "A" | null;
  homeTeam: string | null;
  awayTeam: string | null;
  competition: string;
  round: string | null;
  disputed: boolean;
  minute: string | null;
  type: string | null;
  typeSimple: string;
  distance: number | null;
  state: GoalState;
  stateLabel: string;
  finalScore: string | null;
  assist: { label: string; name: string | null };
  matchIndex: number;
  matchTotal: number;
  milestones: GoalMilestone[];
  prev: number | null;
  next: number | null;
  video: GoalVideo | null;
};

type VideoLink = {
  player: string;
  match_id: string | null;
  kind: string;
  status: string;
  video_url: string | null;
  label: string | null;
  source_chip: string | null;
  source_tier: number | null;
  source_tier_label: string | null;
  video_title: string | null;
  evidence: string | null;
  access_note: string | null;
};

export const PLAYERS: PlayerKey[] = ["ronaldo", "messi"];

function readJson<T>(root: string, rel: string): T {
  return JSON.parse(readFileSync(join(root, rel), "utf8")) as T;
}

export function assistLabel(goal: Pick<GoalRow, "assist_status" | "assisted_by">): { label: string; name: string | null } {
  if (goal.assist_status === "named" && goal.assisted_by) return { label: goal.assisted_by, name: goal.assisted_by };
  if (goal.assist_status === "penalty") return { label: "None, penalty", name: null };
  if (goal.assist_status === "free_kick") return { label: "None, direct free kick", name: null };
  if (goal.assist_status === "solo") return { label: "None, solo goal", name: null };
  return { label: "Not recorded by the source", name: null };
}

/** Only links the curated file marks as a verified video. Never a search link. */
export function videoIndex(links: VideoLink[]): Map<string, GoalVideo> {
  const map = new Map<string, GoalVideo>();
  for (const link of links) {
    if (link.kind !== "goal" || link.status !== "video" || !link.video_url || !link.match_id) continue;
    if (!/^https:\/\//.test(link.video_url) || /\/results\?search_query=/.test(link.video_url)) continue;
    map.set(`${link.player}|${link.match_id}`, {
      url: link.video_url,
      label: link.label,
      chip: link.source_chip,
      tier: link.source_tier,
      tierLabel: link.source_tier_label,
      title: link.video_title,
      evidence: link.evidence,
      accessNote: link.access_note,
    });
  }
  return map;
}

export function buildGoalPages(player: PlayerKey, rows: GoalRow[], videos: Map<string, GoalVideo>): GoalPage[] {
  const goals = seniorGoals(rows);
  const milestones = goalMilestones(goals);
  const bySeason = new Map<string, SeniorGoal[]>();
  const byMatch = new Map<string, SeniorGoal[]>();
  for (const goal of goals) {
    const season = String(goal.season_id ?? goal.season ?? "");
    bySeason.set(season, [...(bySeason.get(season) ?? []), goal]);
    const match = goal.match_id || `${goal.date}|${goal.opponent}`;
    byMatch.set(match, [...(byMatch.get(match) ?? []), goal]);
  }
  return goals.map((goal) => {
    const seasonList = bySeason.get(String(goal.season_id ?? goal.season ?? "")) ?? [goal];
    const matchList = byMatch.get(goal.match_id || `${goal.date}|${goal.opponent}`) ?? [goal];
    const state = classifyGoal(goal);
    const venue = goal.venue === "H" || goal.venue === "A" ? goal.venue : null;
    return {
      player,
      slug: goalSlug(player, goal.career),
      career: goal.career,
      total: goals.length,
      date: goal.date,
      season: goal.season ?? null,
      seasonIndex: seasonList.indexOf(goal) + 1,
      seasonTotal: seasonList.length,
      team: goal.team,
      opponent: goal.opponent,
      venue,
      homeTeam: venue === "H" ? goal.team : venue === "A" ? goal.opponent : null,
      awayTeam: venue === "H" ? goal.opponent : venue === "A" ? goal.team : null,
      competition: goal.competition,
      round: goal.round ? (/^\d+$/.test(goal.round) ? `Matchday ${goal.round}` : goal.round) : null,
      disputed: Boolean(goal.disputed),
      minute: goal.minute,
      type: goal.type && goal.type !== "Not reported" ? goal.type : null,
      typeSimple: goal.type_simple ?? "not_reported",
      distance: goal.distance_m ?? null,
      state,
      stateLabel: GAME_STATE_LABEL[state.state as GameState],
      finalScore: goal.final_score,
      assist: assistLabel(goal),
      matchIndex: matchList.indexOf(goal) + 1,
      matchTotal: matchList.length,
      milestones: milestones.get(goal.career) ?? [],
      prev: goal.career > 1 ? goal.career - 1 : null,
      next: goal.career < goals.length ? goal.career + 1 : null,
      video: goal.match_id ? videos.get(`${player}|${goal.match_id}`) ?? null : null,
    };
  });
}

let cache: Record<PlayerKey, GoalPage[]> | null = null;

export function loadGoalPages(root = process.cwd()): Record<PlayerKey, GoalPage[]> {
  if (cache) return cache;
  const videos = videoIndex(readJson<{ links: VideoLink[] }>(root, "data/video-links.json").links);
  cache = {
    ronaldo: buildGoalPages("ronaldo", readJson<GoalRow[]>(root, "data/generated/goals-ronaldo.json"), videos),
    messi: buildGoalPages("messi", readJson<GoalRow[]>(root, "data/generated/goals-messi.json"), videos),
  };
  return cache;
}

export function findGoalPage(slug: string, root = process.cwd()): GoalPage | null {
  const match = slug.match(/^(ronaldo|messi)-(\d+)$/);
  if (!match) return null;
  const list = loadGoalPages(root)[match[1] as PlayerKey];
  return list[Number(match[2]) - 1] ?? null;
}

export function isMilestone(page: Pick<GoalPage, "milestones">): boolean {
  return page.milestones.length > 0;
}

/** Score after the goal as "Real Madrid 1–2 Barcelona" in home–away order. */
export function scoreLine(page: GoalPage, which: "before" | "after" | "final"): string | null {
  if (!page.homeTeam || !page.awayTeam) return null;
  if (which === "final") {
    const final = page.finalScore?.match(/^(\d+)\s*:\s*(\d+)\s*(.*)$/);
    if (!final) return null;
    const suffix = final[3] ? ` ${final[3].replace(/^on pens$/i, "on penalties").replace(/^AET$/i, "after extra time")}` : "";
    return `${page.homeTeam} ${final[1]}–${final[2]} ${page.awayTeam}${suffix}`;
  }
  const score = which === "before" ? page.state.beforeHomeAway : page.state.afterHomeAway;
  if (!score) return null;
  return `${page.homeTeam} ${score} ${page.awayTeam}`;
}
