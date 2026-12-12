"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AgeChart } from "@/components/AgeChart";
import { CountUp } from "@/components/CountUp";
import { Engraving } from "@/components/Engraving";
import { summary, PLAYER_META, type PlayerId } from "@/lib/data";
import { int } from "@/lib/format";

type GoalOption = {
  id: string;
  label: string;
  as_of: string;
  messi: number;
  ronaldo: number;
  note: string;
};

const players = summary.players;

export function HomeView() {
  const options = useMemo<GoalOption[]>(() => {
    const ledger: GoalOption = {
      id: "ledger",
      label: "Source: This ledger",
      as_of: summary.retrieved_on,
      messi: players.messi.goals_top_level,
      ronaldo: players.ronaldo.goals_top_level,
      note: "Top-level senior matches. Same totals as the Wikipedia list of 4 December 2026. The rows are the goal log.",
    };
    const published = summary.published.goals
      .filter((source) => source.messi != null && source.ronaldo != null)
      .map((source) => ({
        id: source.id,
        label: `Source: ${source.label}`,
        as_of: source.as_of,
        messi: source.messi as number,
        ronaldo: source.ronaldo as number,
        note: source.note,
      }));
    return [ledger, ...published];
  }, []);
  const [sourceId, setSourceId] = useState(options[0].id);
  const source = options.find((option) => option.id === sourceId) ?? options[0];

  return (
    <div className="frame page">
      <section className="hero" aria-label="Career goals">
        {(["ronaldo", "messi"] as PlayerId[]).map((player, index) => (
          <PlayerHero
            key={player}
            player={player}
            goals={source[player]}
            sourceLabel={source.label}
            options={options}
            sourceId={sourceId}
            onSource={setSourceId}
            showControl={index === 0}
          />
        )).reduce<ReactNode[]>((nodes, node, index) => {
          if (index === 1) {
            nodes.push(
              <div className="vs" key="vs" aria-hidden="true">
                <span className="diamond" />
                <i>VS</i>
                <span className="diamond" />
              </div>,
            );
          }
          nodes.push(node);
          return nodes;
        }, [])}
      </section>
      <div className="stat-band">
        <StatRow player="ronaldo" />
        <div />
        <StatRow player="messi" />
      </div>
      <hr className="rule" />
      <AgeChart />
      <p className="stat-note">
        {source.note} As of {source.as_of}. Assists in the row above are Transfermarkt’s top-level match feed ({int(players.ronaldo.assists_top_level)} and {int(players.messi.assists_top_level)}). Wikipedia’s compiled assists, via goatnumbers on 10 December 2026, are 261 and 428. Trophies are senior winning seasons on the Wikipedia honours lists. Messi’s two youth golds are counted on the trophies page.
      </p>
    </div>
  );
}

function PlayerHero({
  player,
  goals,
  sourceLabel,
  options,
  sourceId,
  onSource,
  showControl,
}: {
  player: PlayerId;
  goals: number;
  sourceLabel: string;
  options: GoalOption[];
  sourceId: string;
  onSource: (id: string) => void;
  showControl: boolean;
}) {
  return (
    <div className={player === "messi" ? "hero-side right" : "hero-side"}>
      <Engraving />
      <div className="player-name">{PLAYER_META[player].name}</div>
      <h1 className="display"><CountUp value={goals} /></h1>
      <div className="label goal-caption">Official career goals</div>
      {showControl ? (
        <label>
          <span className="label" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>Goal source</span>
          <select className="source-select" value={sourceId} onChange={(event) => onSource(event.target.value)} aria-label="Goal source">
            {options.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </label>
      ) : (
        <div className="source-select" aria-hidden="true">{sourceLabel}</div>
      )}
    </div>
  );
}

function StatRow({ player }: { player: PlayerId }) {
  const row = players[player];
  const stats = [
    ["Assists", row.assists_top_level],
    ["Appearances", row.appearances_top_level],
    ["Trophies", player === "ronaldo" ? 35 : 45],
    ["Ballon d’Or", player === "ronaldo" ? 5 : 8],
  ] as const;
  return (
    <div className="stat-row">
      {stats.map(([label, value]) => (
        <div className="stat" key={label}>
          <div className="label">{label}</div>
          <b><CountUp value={value} /></b>
        </div>
      ))}
    </div>
  );
}
