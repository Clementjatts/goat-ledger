"use client";

import { useEffect, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { pluralise, prettyDate } from "@/lib/format";
import type { CalendarData, PlayerKey } from "@/lib/goal-stats";

const NAME: Record<PlayerKey, string> = { ronaldo: "Ronaldo", messi: "Messi" };
const LEVELS = [0, 1, 2, 3, 4];

type Year = { year: string; start: number; end: number; goals: number; assists: number };

function level(goals: number, assists: number): number {
  return Math.min(4, goals + assists);
}

function years(data: CalendarData): Year[] {
  const out: Year[] = [];
  data.cells.forEach((cell, index) => {
    const year = cell[0].slice(0, 4);
    let row = out[out.length - 1];
    if (!row || row.year !== year) {
      row = { year, start: index, end: index, goals: 0, assists: 0 };
      out.push(row);
    }
    row.end = index;
    row.goals += cell[1];
    row.assists += cell[2];
  });
  return out;
}

function Grid({ player }: { player: PlayerKey }) {
  const [data, setData] = useState<CalendarData | null>(null);
  const [error, setError] = useState(false);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    let cancel = false;
    fetch(`/stats/calendar-${player}.json`)
      .then((response) => {
        if (!response.ok) throw new Error("load");
        return response.json();
      })
      .then((json: CalendarData) => {
        if (!cancel) setData(json);
      })
      .catch(() => {
        if (!cancel) setError(true);
      });
    return () => {
      cancel = true;
    };
  }, [player]);

  const rows = useMemo(() => (data ? years(data) : []), [data]);
  const totals = useMemo(() => {
    if (!data) return { matches: 0, involved: 0 };
    return { matches: data.cells.length, involved: data.cells.filter((cell) => cell[1] + cell[2] > 0).length };
  }, [data]);

  if (error) return <p className="loading">The scoring calendar did not load.</p>;
  if (!data) return <p className="loading">Drawing the calendar…</p>;

  const cell = active === null ? null : data.cells[active];
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-i]");
    if (target) setActive(Number(target.dataset.i));
  };
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = data.cells.length - 1;
    const current = active ?? last;
    let next = current;
    if (event.key === "ArrowRight") next = Math.min(last, current + 1);
    else if (event.key === "ArrowLeft") next = Math.max(0, current - 1);
    else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const at = rows.findIndex((row) => current >= row.start && current <= row.end);
      const to = rows[at + (event.key === "ArrowUp" ? -1 : 1)];
      if (to) next = Math.min(to.end, to.start + (current - rows[at].start));
    } else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;
    event.preventDefault();
    setActive(next);
    document.getElementById(`cal-${player}-${next}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <div className={`cal-player is-${player}`}>
      <div className="cal-player-head">
        <h3 className={`name-${player}`}>{NAME[player]}</h3>
        <p className="cal-sub">{pluralise(totals.matches, "match")} · goal or assist in {totals.involved.toLocaleString("en-GB")}</p>
      </div>
      <div className="cal-readout" aria-live="polite">
        {cell ? (
          <>
            <b>{prettyDate(cell[0])}</b>
            <span>{cell[6] !== null ? data.teams[cell[6]] : "Team not recorded"} v {cell[5] ?? "opponent not in the goal or assist log"}</span>
            <span>{data.competitions[cell[3]]}{cell[4] ? ` · ${cell[4] === "H" ? "Home" : "Away"}` : ""}</span>
            <span className={`cal-ga name-${player}`}>{pluralise(cell[1], "goal")} · {pluralise(cell[2], "assist")}</span>
          </>
        ) : (
          <span className="cal-hint">Point at or tap a square for the match. Arrow keys move through it.</span>
        )}
      </div>
      <div
        className="cal-scroll"
        tabIndex={0}
        role="group"
        aria-label={`${NAME[player]} scoring calendar, one square per match. Use the arrow keys to read each match.`}
        onPointerOver={pick}
        onPointerDown={pick}
        onKeyDown={move}
      >
        {rows.map((row) => (
          <div key={row.year} className="cal-row">
            <div className="cal-year">
              <b>{row.year}</b>
              <span>{row.goals} G · {row.assists} A</span>
            </div>
            <div className="cal-cells">
              {data.cells.slice(row.start, row.end + 1).map((match, offset) => {
                const index = row.start + offset;
                return (
                  <i
                    key={index}
                    id={`cal-${player}-${index}`}
                    data-i={index}
                    className={`cal-cell l${level(match[1], match[2])}${active === index ? " is-active" : ""}`}
                    title={`${prettyDate(match[0])} · ${match[5] ? `v ${match[5]} · ` : ""}${pluralise(match[1], "goal")}, ${pluralise(match[2], "assist")}`}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One square per top-level match, grouped by calendar year, shaded by goals plus assists. */
export function ScoringCalendar({ players }: { players: PlayerKey[] }) {
  return (
    <section className="dash-card stats-block cal-block" aria-labelledby="cal-head">
      <div className="stats-head">
        <div>
          <p className="kicker">Scoring calendar</p>
          <h2 id="cal-head" className="stats-title">Every match, one square</h2>
        </div>
        <div className="cal-legend" aria-label="Shading: goals plus assists in the match">
          <span className="label">G + A</span>
          {LEVELS.map((step) => (
            <span key={step} className="cal-legend-step">
              {players.map((player) => <i key={player} className={`cal-cell l${step} is-${player}`} />)}
              <span>{step === 4 ? "4+" : step}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="cal-players">
        {players.map((player) => <Grid key={player} player={player} />)}
      </div>
      <p className="stat-note">
        Each square is one top-level match in date order, one row per calendar year. Shade is goals plus assists in that match: empty for none, then 1, 2, 3 and 4 or more. G and A beside each year are its goals and assists. The opponent is shown when a goal or assist that day names it; the match index itself has no opponent column.
      </p>
    </section>
  );
}
