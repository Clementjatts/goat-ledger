"use client";

import Link from "next/link";
import { useState } from "react";
import { ADDED_TIME, EXTRA_MINUTES, MONTH_DAYS, REGULAR_MINUTES, type BingoGoal, type BingoSide } from "@/lib/bingo";
import { longDate, pluralise, prettyDate } from "@/lib/format";
import { path } from "@/lib/site";

type Player = "ronaldo" | "messi";
type Board = "minutes" | "days";
const PLAYERS: [Player, string][] = [["ronaldo", "Ronaldo"], ["messi", "Messi"]];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// A leap year, so 29 February has a name too.
const dayName = (key: string) => longDate(`2000-${key}`).replace(/ 2000$/, "");
const minuteName = (key: string) => (key.endsWith("+") ? `Added time after ${key.slice(0, -1)}` : `Minute ${key}`);
const heat = (count: number) => (count === 0 ? 0 : count < 4 ? 1 : count < 8 ? 2 : count < 13 ? 3 : 4);
const dayHeat = (count: number) => Math.min(count, 4);

export function BingoBoard({ sides }: { sides: Record<Player, BingoSide> }) {
  const [player, setPlayer] = useState<Player>("ronaldo");
  const [open, setOpen] = useState<{ board: Board; key: string } | null>(null);
  const side = sides[player];
  const name = player === "ronaldo" ? "Ronaldo" : "Messi";

  const cell = (board: Board, key: string, text: string) => {
    const count = side[board][key]?.length ?? 0;
    const active = open?.board === board && open.key === key;
    const label = board === "minutes" ? minuteName(key) : dayName(key);
    return (
      <button
        key={key}
        type="button"
        className={`bingo-cell heat-${board === "minutes" ? heat(count) : dayHeat(count)}`}
        aria-pressed={active}
        aria-label={`${label}: ${count ? pluralise(count, "goal") : "no goal"}`}
        onClick={() => setOpen(active ? null : { board, key })}
      >
        {text}
      </button>
    );
  };

  const panel = (board: Board) => {
    if (open?.board !== board) return <p className="bingo-panel stat-note" role="status">Pick a square to see the goals.</p>;
    const goals: BingoGoal[] = side[board][open.key] ?? [];
    return (
      <div className="bingo-panel" role="status">
        <p><b>{board === "minutes" ? minuteName(open.key) : dayName(open.key)}</b> · {goals.length ? pluralise(goals.length, "goal") : `${name} has not scored here`}</p>
        {goals.length ? (
          <ol className="goal-links">
            {goals.map(([slug, date, opponent, minute]) => (
              <li key={slug}>
                <Link href={path(`/goal/${slug}`)} prefetch={false}>
                  <span className="period-goal-n">{slug.split("-")[1]}</span>
                  <span className="period-goal-main"><b>{opponent}</b><small>{prettyDate(date)}</small></span>
                  <span className="period-goal-min">{minute}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    );
  };

  const missing = REGULAR_MINUTES.filter((key) => !side.minutes[key]);
  const missingDays = MONTH_DAYS.flat().filter((key) => !side.days[key]).length;

  return (
    <div className={`bingo is-${player}`}>
      <div className="bucket-tabs" role="group" aria-label="Player">
        {PLAYERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={player === id} onClick={() => setPlayer(id)}>{label}</button>
        ))}
      </div>
      <section aria-labelledby="bingo-minutes">
        <h2 id="bingo-minutes">Every minute</h2>
        <p className="bingo-status">
          {missing.length ? `${name} still needs ${missing.length === 1 ? "minute" : "minutes"} ${missing.join(", ")}.` : `Full house. ${name} has scored in every minute from 1 to 90.`}
        </p>
        <div className="bingo-layout">
          <div>
            <div className="bingo-minutes">{REGULAR_MINUTES.map((key) => cell("minutes", key, key))}</div>
            <p className="label">Added time</p>
            <div className="bingo-minutes">{ADDED_TIME.map((key) => cell("minutes", key, key))}</div>
            <p className="label">Extra time</p>
            <div className="bingo-minutes">{EXTRA_MINUTES.map((key) => cell("minutes", key, key))}</div>
          </div>
          {panel("minutes")}
        </div>
      </section>
      <section aria-labelledby="bingo-days">
        <h2 id="bingo-days">Every date</h2>
        <p className="bingo-status">{missingDays ? `${name} has ${missingDays} of 366 dates left.` : `Full house. ${name} has scored on every date of the year.`}</p>
        <div className="bingo-layout">
          <div className="bingo-months">
            {MONTH_DAYS.map((days, month) => (
              <div key={MONTHS[month]} role="group" aria-label={MONTHS[month]}>
                <p className="label">{MONTHS[month]}</p>
                <div className="bingo-days">{days.map((key) => cell("days", key, String(Number(key.slice(3)))))}</div>
              </div>
            ))}
          </div>
          {panel("days")}
        </div>
      </section>
    </div>
  );
}
