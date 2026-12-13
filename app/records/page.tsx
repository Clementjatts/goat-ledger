"use client";

import { useMemo, useState } from "react";
import { RecordStrip } from "@/components/ChartFigures";
import { records, viewStats, PLAYER_META, PLAYER_ORDER, type PlayerId } from "@/lib/data";
import { coverageLine } from "@/lib/stats";

export default function Page() {
  const [player, setPlayer] = useState<PlayerId>("ronaldo");
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const pack = records.players[player];
  const items = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return pack.items.filter((item) => !needle || `${item.section} ${item.text}`.toLowerCase().includes(needle));
  }, [pack.items, query]);
  return (
    <div className="frame page">
      <p className="kicker">Records</p>
      <div className="section-head">
        <h2>Records held</h2>
        <div className="toggles">
          {PLAYER_ORDER.map((id) => (
            <button key={id} type="button" aria-pressed={player === id} onClick={() => setPlayer(id)}>{PLAYER_META[id].short}</button>
          ))}
        </div>
      </div>
      <div className="scoreboard">
        {PLAYER_ORDER.map((id) => (
          <article key={id} className={`dash-card ${id}`}>
            <p className="kicker">{PLAYER_META[id].short}</p>
            <b>{records.players[id].items.length}</b>
            <span>Quoted record lines</span>
          </article>
        ))}
      </div>
      <div className="records-layout">
        <nav className="cat-rail" aria-label="Record sections">
          <button type="button" aria-pressed={section === "all"} onClick={() => setSection("all")}>All</button>
          {[...new Set(pack.items.map((item) => item.section))].map((name) => (
            <button key={name} type="button" aria-pressed={section === name} onClick={() => setSection(name)}>{name}</button>
          ))}
        </nav>
        <div className="record-grid">
          {items.filter((item) => section === "all" || item.section === section).map((item) => {
            const badge = item.text.match(/:\s*([\d,]+(?:\.\d+)?)/)?.[1] || "★";
            return (
              <article key={`${item.section}-${item.text}`} className={`record-tile ${player}`}>
                <h3>{item.text.split(":")[0]}</h3>
                <b>{badge}</b>
                <p>{item.text}</p>
              </article>
            );
          })}
        </div>
      </div>
      <details className="how-counted"><summary>How this is counted</summary>
      <p className="lede">{records.note}</p>
      <RecordStrip />
      <p className="stat-note">
        The figures above follow the goal switch. {coverageLine("ronaldo")} {coverageLine("messi")} Non-penalty goals: Ronaldo {viewStats.players.ronaldo.non_penalty}, Messi {viewStats.players.messi.non_penalty}. The sentences below are quoted from Wikipedia and do not change with the switch.
      </p>
      <p className="stat-note">
        {pack.updated ? `Wikipedia marks this section updated ${pack.updated}. Figures inside it can lag the 13 December 2026 goal log. ` : "This section had no Updated template on the copy retrieved 13 December 2026. "}
        <a className="watch" href={pack.source_url}>Source ▸</a>
      </p>
      </details>
      <div className="filters">
        <input className="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records" aria-label="Search records" />
      </div>
    </div>
  );
}
