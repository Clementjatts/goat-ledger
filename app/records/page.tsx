"use client";

import { useMemo, useState } from "react";
import { RecordStrip } from "@/components/ChartFigures";
import { records, viewStats, PLAYER_META, PLAYER_ORDER, type PlayerId } from "@/lib/data";
import { coverageLine } from "@/lib/stats";

export default function Page() {
  const [player, setPlayer] = useState<PlayerId>("ronaldo");
  const [query, setQuery] = useState("");
  const pack = records.players[player];
  const items = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return pack.items.filter((item) => !needle || `${item.section} ${item.text}`.toLowerCase().includes(needle));
  }, [pack.items, query]);
  const sections = [...new Set(items.map((item) => item.section))];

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
      <p className="lede">{records.note}</p>
      <RecordStrip />
      <p className="stat-note">
        The figures above follow the goal switch. {coverageLine("ronaldo")} {coverageLine("messi")} Non-penalty goals: Ronaldo {viewStats.players.ronaldo.non_penalty}, Messi {viewStats.players.messi.non_penalty}. The sentences below are quoted from Wikipedia and do not change with the switch.
      </p>
      <p className="stat-note">
        {pack.updated ? `Wikipedia marks this section updated ${pack.updated}. Figures inside it can lag the 13 December 2026 goal log. ` : "This section had no Updated template on the copy retrieved 13 December 2026. "}
        <a className="watch" href={pack.source_url}>Source ▸</a>
      </p>
      <div className="filters">
        <input className="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records" aria-label="Search records" />
      </div>
      <div className="dash-grid">
      {sections.map((section) => (
        <section className="dash-card record-card" key={section}>
          <h2>{section}</h2>
          <ul>
            {items.filter((item) => item.section === section).map((item) => {
              const badge = item.text.match(/:\s*([\d,]+(?:\.\d+)?)/)?.[1] || null;
              return (
                <li key={`${section}-${item.text}`} className="record-line">
                  {badge ? <b>{badge}</b> : null}
                  <span>{item.text}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      </div>
    </div>
  );
}
