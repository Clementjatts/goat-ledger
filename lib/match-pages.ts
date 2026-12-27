// Build-time model for the /match/ pages and the match lists. Server only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadGoalRows } from "./goal-rows.ts";
import { goalSlug, seniorGoals, type PlayerKey, type SeniorGoal } from "./goal-stats.ts";
import { loadMatches, loadPenaltyDetails, loadPlaces, type MatchLog, type MatchPlace, type PenaltyMiss, type Shootout } from "./matches.ts";
import { opponentSlug } from "./opponents.mjs";

export type MatchVideo = { url: string; label: string | null; chip: string | null; title: string | null };
export type MatchPage = {
  player: PlayerKey;
  slug: string;
  /** Place among his senior matches, from 1. */
  n: number;
  total: number;
  log: MatchLog;
  place: MatchPlace | null;
  goals: (SeniorGoal & { slug: string })[];
  assists: { scorer: string | null }[];
  misses: PenaltyMiss[];
  shootout: Shootout | null;
  /** Career totals once this match was over. */
  goalsAfter: number;
  assistsAfter: number;
  video: MatchVideo | null;
  prev: { slug: string; opponent: string | null } | null;
  next: { slug: string; opponent: string | null } | null;
  /** The other player's page, when they met. */
  rival: string | null;
};

type AssistRow = {
  scope: string;
  match_id: string | null;
  scorer: string | null;
  scorer_status: string;
  watch?: { kind: string; url?: string | null; label?: string | null; chip?: string | null; title?: string | null };
};

const PLAYERS: PlayerKey[] = ["ronaldo", "messi"];

export const matchSlug = (player: PlayerKey, match: Pick<MatchLog, "date" | "opponent">) => `${player}-${match.date}-${opponentSlug(match.opponent ?? "opponent")}`;
export const matchPath = (player: PlayerKey, match: Pick<MatchLog, "date" | "opponent">) => `/match/${matchSlug(player, match)}`;

/** Home side first, as on a scoreboard. His team comes first on neutral ground. */
export function scoreSides(match: MatchLog) {
  const own = { name: match.team, goals: match.goals_for, kicks: match.kicks_for, his: true };
  const other = { name: match.opponent ?? "Opponent not recorded", goals: match.goals_against, kicks: match.kicks_against, his: false };
  return match.venue === "A" ? [other, own] : [own, other];
}

export function scoreText(match: MatchLog): string {
  const [first, second] = scoreSides(match);
  return first.goals == null || second.goals == null ? "Score not recorded" : `${first.name} ${first.goals}–${second.goals} ${second.name}`;
}

export function matchResult(match: MatchLog): "Won" | "Drew" | "Lost" | null {
  if (match.goals_for == null || match.goals_against == null) return null;
  return match.goals_for > match.goals_against ? "Won" : match.goals_for === match.goals_against ? "Drew" : "Lost";
}

/** "Quarter-final", "Group stage" or "Matchday 8". */
export function matchStage(match: MatchLog, place: MatchPlace | null): string | null {
  if (place?.stage) return place.stage;
  if (!match.round) return null;
  if (!/^\d+$/.test(match.round)) return match.round;
  return match.category === "domestic_league" ? `Matchday ${match.round}` : null;
}

function byMatch<T extends { match_id?: string | null }>(rows: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const key = String(row.match_id ?? "");
    const list = map.get(key);
    if (list) list.push(row);
    else map.set(key, [row]);
  }
  return map;
}

let cache: Record<PlayerKey, MatchPage[]> | null = null;

export function loadMatchPages(): Record<PlayerKey, MatchPage[]> {
  if (cache) return cache;
  const logs = loadMatches();
  const places = loadPlaces();
  const details = loadPenaltyDetails();
  const slugs = {} as Record<PlayerKey, Map<string, string>>;
  for (const player of PLAYERS) slugs[player] = new Map(logs[player].map((match) => [match.match_id, matchSlug(player, match)]));

  const build = (player: PlayerKey): MatchPage[] => {
    const other = player === "ronaldo" ? "messi" : "ronaldo";
    const assistRows = JSON.parse(readFileSync(join(process.cwd(), "data/generated", `assists-${player}.json`), "utf8")) as AssistRow[];
    const goals = byMatch(seniorGoals(loadGoalRows()[player]));
    const assists = byMatch(assistRows.filter((row) => row.scope === "top_level"));
    const misses = byMatch(details.misses.filter((row) => row.player === player));
    const shootouts = byMatch(details.shootouts.filter((row) => row.player === player));
    const rows = logs[player];
    let goalsAfter = 0;
    let assistsAfter = 0;
    const step = (match: MatchLog | undefined) => (match ? { slug: matchSlug(player, match), opponent: match.opponent } : null);
    return rows.map((log, index) => {
      goalsAfter += log.goals;
      assistsAfter += log.assists;
      const ownGoals = goals.get(log.match_id) ?? [];
      const ownAssists = assists.get(log.match_id) ?? [];
      const watch = [...ownGoals, ...ownAssists].map((row) => (row as AssistRow).watch).find((item) => item?.kind === "video" && item.url?.startsWith("https://"));
      return {
        player,
        slug: matchSlug(player, log),
        n: index + 1,
        total: rows.length,
        log,
        place: places.get(`${player}|${log.match_id}`) ?? null,
        goals: ownGoals.map((goal) => ({ ...goal, slug: goalSlug(player, goal.career) })),
        assists: ownAssists.map((row) => ({ scorer: row.scorer_status === "named" ? row.scorer : null })),
        misses: misses.get(log.match_id) ?? [],
        shootout: shootouts.get(log.match_id)?.[0] ?? null,
        goalsAfter,
        assistsAfter,
        video: watch ? { url: watch.url!, label: watch.label ?? null, chip: watch.chip ?? null, title: watch.title ?? null } : null,
        prev: step(rows[index - 1]),
        next: step(rows[index + 1]),
        rival: slugs[other].get(log.match_id) ?? null,
      };
    });
  };
  cache = { ronaldo: build("ronaldo"), messi: build("messi") };
  return cache;
}

let index: Map<string, MatchPage> | null = null;
export function findMatchPage(slug: string): MatchPage | undefined {
  index ??= new Map(PLAYERS.flatMap((player) => loadMatchPages()[player].map((page) => [page.slug, page] as const)));
  return index.get(slug);
}
