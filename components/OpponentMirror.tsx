import { flagFor } from "@/components/TeamChip";
import { pluralise } from "@/lib/format";
import type { OpponentRow, SideRecord } from "@/lib/opponents.mjs";

export function SideLine({ side }: { side: SideRecord }) {
  return (
    <div className="opp-stat">
      <span>{pluralise(side.goals, "goal")}</span>
      {" "}
      <span>{pluralise(side.assists, "assist")}</span>
      {" "}
      <span>{pluralise(side.appearances, "app")}</span>
      {" "}
      <span className="opp-record">{side.wins}–{side.draws}–{side.losses} W–D–L</span>
      {side.unknown > 0 ? (
        <>
          {" "}
          <span>{pluralise(side.unknown, "unrecorded")}</span>
        </>
      ) : null}
    </div>
  );
}

export function OpponentName({ row }: { row: Pick<OpponentRow, "name" | "shared"> }) {
  const flag = flagFor(row.name);
  return (
    <span className="opp-name">
      {flag ? <span className="chip-flag" aria-hidden="true">{flag}</span> : null}
      <span>{row.name}</span>
      {row.shared ? <span className="opp-both">Both</span> : <span className="opp-both is-quiet">One side</span>}
    </span>
  );
}
