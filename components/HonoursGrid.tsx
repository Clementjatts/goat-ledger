"use client";

import { useState } from "react";
import awards from "@/data/generated/individual-honours.json";
import type { PlayerId } from "@/lib/data";
import { Butterfly, SideLegend } from "@/components/Dashboards";

function HonoursStatic() {
  const families = ["ballon", "boot", "fifa_best", "selection", "other"] as const;
  const label: Record<string, string> = { ballon: "Ballon d’Or", boot: "Golden boots", fifa_best: "FIFA Best", selection: "Team of the year", other: "Other" };
  const [family, setFamily] = useState("all");
  const count = (player: string, family: string) => awards.events.filter((event) => event.player === player && event.family === family).length;
  const start = Math.min(...awards.events.map((event) => event.sort));
  const end = Math.max(...awards.events.map((event) => event.sort));
  const years = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  const maxFamily = Math.max(...families.map((family) => Math.max(count("ronaldo", family), count("messi", family))), 1);
  const flags = { ronaldo: "🇵🇹", messi: "🇦🇷" };
  return (
    <div className="honours-layout">
      <div>
        <div className="honour-heroes">
          {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
            <article key={player} className={`dash-card ${player}`}>
              <p className="kicker"><span className="chip-flag">{flags[player]}</span> {player === "ronaldo" ? "Cristiano Ronaldo" : "Lionel Messi"}</p>
              {" "}
              <b className="stat-value">{awards.events.filter((event) => event.player === player).length}</b>
              {" "}
              <span>Awards</span>
            </article>
          ))}
        </div>
        <div className="pill-row" role="group" aria-label="Award family">
          {[["all", "All families"], ["ballon", "Ballon d’Or"], ["boot", "Golden boots"], ["fifa_best", "FIFA Best"], ["selection", "Selections"]].map(([id, name]) => (
            <button key={id} type="button" aria-pressed={family === id} onClick={() => setFamily(id)}>{name}</button>
          ))}
        </div>
        {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
          <div className="tl-row" key={player}>
            <span className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{player === "ronaldo" ? "Ronaldo" : "Messi"}</span>
            <div className="tl-track">
              {years.map((year) => {
                const marks = awards.events.filter((event) => event.player === player && event.sort === year && (family === "all" || event.family === family));
                return (
                  <div className="tl-cell" key={year}>
                    <small>{String(year).slice(2)}</small>
                    <div>
                      {marks.length ? marks.map((event) => <i key={event.award} className={`hex ${player === "ronaldo" ? "ron" : "mes"}`} title={`${event.award} ${event.season}`} />) : <i className="hex empty" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <article className="dash-card family-card">
        <h3>Award families</h3>
        <SideLegend />
        {families.map((family) => (
          <Butterfly key={family} label={label[family]} left={count("ronaldo", family)} right={count("messi", family)} max={maxFamily} />
        ))}
        <p className="stat-note">{awards.unparsed.length} lines had no year and are not on the timeline.</p>
      </article>
    </div>
  );
}

export function HonoursGrid() {
  return <HonoursStatic />;
}
