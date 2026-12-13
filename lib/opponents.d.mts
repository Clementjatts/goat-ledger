export type SideRecord = {
  goals: number;
  assists: number;
  appearances: number;
  wins: number;
  draws: number;
  losses: number;
  unknown: number;
};

export type OpponentMatch = {
  matchId: string | null;
  date: string;
  season: string | null;
  team: string;
  competition: string;
  venue: string | null;
  goals: number;
  assists: number;
  result: "win" | "draw" | "loss" | "unknown";
  score: string | null;
};

export type OpponentRow = {
  slug: string;
  name: string;
  shared: boolean;
  ronaldo: SideRecord;
  messi: SideRecord;
};

export type OpponentCoverage = {
  ronaldo: { matches: number; appearances: number | null; goals: number; assists: number };
  messi: { matches: number; appearances: number | null; goals: number; assists: number };
  opponents: number;
  shared: number;
  partial: boolean;
};

export type OpponentCatalog = {
  opponents: OpponentRow[];
  matches: Record<string, { ronaldo: OpponentMatch[]; messi: OpponentMatch[] }>;
  coverage: OpponentCoverage;
};

export function normaliseOpponent(name: string | null | undefined): string;
export function opponentSlug(name: string): string;
export function scoreLabel(finalScore: string | null | undefined): string | null;
export function matchResult(venue: string | null | undefined, finalScore: string | null | undefined): OpponentMatch["result"];
export function buildOpponentCatalog(input?: {
  ronaldoGoals?: readonly unknown[];
  messiGoals?: readonly unknown[];
  ronaldoAssists?: readonly unknown[];
  messiAssists?: readonly unknown[];
  careerAppearances?: { ronaldo?: number | null; messi?: number | null };
}): OpponentCatalog;
export function filterOpponents(opponents: readonly OpponentRow[], options?: { q?: string; shared?: boolean }): OpponentRow[];
export function sortOpponents(opponents: readonly OpponentRow[], sort?: string, dir?: "asc" | "desc"): OpponentRow[];
export const OPPONENT_NORMALISATION: string;
export const OPPONENT_COVERAGE: string;
