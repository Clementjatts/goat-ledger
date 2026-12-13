import { noun } from "@/lib/format";
import { viewStats } from "@/lib/data";
import type { PlayerId } from "@/lib/data";

export type GoalBasis = "all" | "np";
export type RateMode = "total" | "per90" | "per-match";

export function careerNumber(player: PlayerId, basis: GoalBasis, rate: RateMode, kind: "goals" | "assists" = "goals"): number | null {
  const row = viewStats.players[player];
  if (kind === "assists") {
    if (rate === "per90") return row.minutes ? (row.assists_with_minutes * 90) / row.minutes : null;
    if (rate === "per-match") return row.matches ? row.assists / row.matches : null;
    return row.assists;
  }
  const goals = basis === "np" ? row.non_penalty : row.goals;
  const withMinutes = basis === "np" ? row.non_penalty_with_minutes : row.goals_with_minutes;
  if (rate === "per90") return row.minutes ? (withMinutes * 90) / row.minutes : null;
  if (rate === "per-match") return row.matches ? goals / row.matches : null;
  return goals;
}

export function coverageLine(player: PlayerId): string {
  const row = viewStats.players[player];
  return `Minutes known for ${row.minutes_known.toLocaleString("en-GB")} of ${row.matches.toLocaleString("en-GB")} top-level ${noun(row.matches, "match")}.`;
}

export function rateLabel(rate: RateMode): string {
  if (rate === "per90") return "per 90";
  if (rate === "per-match") return "per match";
  return "total";
}
