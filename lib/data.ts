import summaryJson from "@/data/generated/summary.json";
import claimsJson from "@/data/generated/claims.json";
import honoursJson from "@/data/generated/honours.json";
import recordsJson from "@/data/generated/records.json";
import roadJson from "@/data/generated/road-to-1000.json";
import headToHeadJson from "@/data/generated/head-to-head.json";
import viewStatsJson from "@/data/generated/view-stats.json";

export const summary = summaryJson;
export const claims = claimsJson;
export const honours = honoursJson;
export const records = recordsJson;
export const road = roadJson;
export const headToHead = headToHeadJson;
export const viewStats = viewStatsJson;

export type PlayerId = "ronaldo" | "messi";

export const PLAYER_ORDER: PlayerId[] = ["ronaldo", "messi"];

export const PLAYER_META: Record<PlayerId, { name: string; short: string; country: string; possessive: string }> = {
  ronaldo: { name: "Cristiano Ronaldo", short: "Ronaldo", country: "Portugal", possessive: "Ronaldo's" },
  messi: { name: "Lionel Messi", short: "Messi", country: "Argentina", possessive: "Messi's" },
};

export function isPlayer(value: string): value is PlayerId {
  return value === "ronaldo" || value === "messi";
}
