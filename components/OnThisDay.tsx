"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { goalsOnDay, londonDay, type DayGoal, type PlayerKey } from "@/lib/goal-stats";
import { int, pluralise } from "@/lib/format";
import { path } from "@/lib/site";

const ORDER: PlayerKey[] = ["ronaldo", "messi"];
const NAME: Record<PlayerKey, string> = { ronaldo: "Ronaldo", messi: "Messi" };
const COUNTRY: Record<PlayerKey, string> = { ronaldo: "Portugal", messi: "Argentina" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type State = { key: string; year: number; goals: DayGoal[] } | { key: string; year: number; error: true } | null;

function dayLabel(key: string): string {
  const [month, day] = key.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}

/**
 * Goals scored on today's date in earlier years. The date is read in the
 * browser in Europe/London time, so the static page stays right every day
 * without a rebuild; only that day's small JSON file is fetched.
 */
export function OnThisDay() {
  const [state, setState] = useState<State>(null);

  useEffect(() => {
    let cancel = false;
    const { key, year } = londonDay(new Date());
    fetch(`/stats/on-this-day/${key}.json`)
      .then((response) => {
        if (!response.ok) throw new Error("load");
        return response.json();
      })
      .then((rows: DayGoal[]) => {
        if (!cancel) setState({ key, year, goals: goalsOnDay({ [key]: rows }, key, year) });
      })
      .catch(() => {
        if (!cancel) setState({ key, year, error: true });
      });
    return () => {
      cancel = true;
    };
  }, []);

  const goals = state && "goals" in state ? state.goals : [];
  const total = goals.length;

  return (
    <section className="otd-strip" aria-labelledby="otd-head">
      <div className="week-head">
        <p className="kicker" id="otd-head">On this day</p>
        <p className="week-stamp">{state ? `${dayLabel(state.key)} in earlier years · UK date` : "Reading today’s date…"}</p>
      </div>
      {state && "error" in state ? <p className="otd-empty">Today’s goals did not load.</p> : null}
      {state && "goals" in state && total === 0 ? (
        <div className="otd-empty">
          <p className="otd-empty-title">A blank page in both ledgers.</p>
          <p>Neither player has a top-level goal dated {dayLabel(state.key)}. Every goal page is still a click away in the <Link href={path("/goals/ronaldo")} className="name-ronaldo">Ronaldo</Link> and <Link href={path("/goals/messi")} className="name-messi">Messi</Link> ledgers.</p>
        </div>
      ) : null}
      {state && "goals" in state && total > 0 ? (
        <div className="week-grid otd-grid">
          {ORDER.map((player) => {
            const rows = goals.filter((row) => row[0] === player);
            return (
              <article key={player} className={`week-card otd-card week-${player}`}>
                <div className="otd-card-head">
                  <h2 className="week-name">{NAME[player]}</h2>
                  <p className="week-country">{COUNTRY[player]} · {pluralise(rows.length, "goal")}</p>
                </div>
                {rows.length ? (
                  <ol className="otd-list">
                    {rows.map((row) => (
                      <li key={row[1]}>
                        <Link href={path(`/goal/${row[0]}-${row[1]}`)} className="otd-goal">
                          <span className="otd-year">{row[2]}</span>
                          <span className="otd-body">
                            <span className="otd-title">Goal {int(row[1])} <i>v</i> {row[3] || "opponent not recorded"}</span>
                            <span className="otd-meta">{row[4]} · {row[5]}{row[6] ? ` · ${row[6]}` : ""} · {pluralise(state.year - row[2], "year")} ago</span>
                          </span>
                          <span className="otd-go" aria-hidden="true">→</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="week-fallback">No {NAME[player]} goal on {dayLabel(state.key)}.</p>
                )}
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
