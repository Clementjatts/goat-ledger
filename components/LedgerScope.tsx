"use client";

import Link from "next/link";
import { path } from "@/lib/site";
import type { PlayerId } from "@/lib/data";

export function LedgerScope({
  player,
  kind,
  query,
  scope,
  onScope,
}: {
  player: PlayerId;
  kind: "goals" | "assists";
  query: string;
  scope: string;
  onScope: (scope: "top_level" | "all") => void;
}) {
  return (
    <div className="scope-switch">
      <div className="segment" role="group" aria-label="Player">
        <Link href={path(`/${kind}/ronaldo/${query}`)} aria-current={player === "ronaldo" ? "page" : undefined}>Ronaldo</Link>
        <Link href={path(`/${kind}/messi/${query}`)} aria-current={player === "messi" ? "page" : undefined}>Messi</Link>
      </div>
      <div className="segment" role="group" aria-label="Which matches">
        <button type="button" aria-pressed={scope === "top_level"} onClick={() => onScope("top_level")}>Top-level</button>
        <button type="button" aria-pressed={scope === "all"} onClick={() => onScope("all")}>All recorded</button>
      </div>
    </div>
  );
}
