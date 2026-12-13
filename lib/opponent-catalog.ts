import messiAssists from "@/data/generated/assists-messi.json";
import ronaldoAssists from "@/data/generated/assists-ronaldo.json";
import messiGoals from "@/data/generated/goals-messi.json";
import ronaldoGoals from "@/data/generated/goals-ronaldo.json";
import { summary } from "@/lib/data";
import { buildOpponentCatalog, type OpponentCatalog } from "@/lib/opponents.mjs";

let cached: OpponentCatalog | null = null;

export function getOpponentCatalog(): OpponentCatalog {
  if (!cached) {
    cached = buildOpponentCatalog({
      ronaldoGoals,
      messiGoals,
      ronaldoAssists,
      messiAssists,
      careerAppearances: {
        ronaldo: summary.players.ronaldo.appearances_top_level,
        messi: summary.players.messi.appearances_top_level,
      },
    });
  }
  return cached;
}
