"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { int, pluralise, prettyDate } from "@/lib/format";
import { path } from "@/lib/site";

/** [page, date, opponent, competition, season, team, score, goals, assists] */
export type MatchRow = [string, string, string, string, string, string, string, number, number];
type Show = "all" | "scored" | "blank" | "hat-trick";

const SHOW: [Show, string][] = [["all", "All"], ["scored", "Scored"], ["blank", "No goal"], ["hat-trick", "Three or more"]];
const STEP = 50;
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const unique = (values: string[]) => [...new Set(values)];

export function MatchExplorer({ rows, player }: { rows: MatchRow[]; player: "ronaldo" | "messi" }) {
  const [text, setText] = useState("");
  const [season, setSeason] = useState("");
  const [competition, setCompetition] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [limit, setLimit] = useState(STEP);

  const newest = useMemo(() => [...rows].reverse(), [rows]);
  const seasons = useMemo(() => unique(newest.map((row) => row[4])), [newest]);
  const competitions = useMemo(() => unique(rows.map((row) => row[3])).sort((a, b) => a.localeCompare(b)), [rows]);
  const found = useMemo(() => {
    const words = fold(text).split(/\s+/).filter(Boolean);
    return newest.filter((row) =>
      (!season || row[4] === season)
      && (!competition || row[3] === competition)
      && (show === "all" || (show === "scored" ? row[7] > 0 : show === "blank" ? row[7] === 0 : row[7] > 2))
      && words.every((word) => fold(`${row[2]} ${row[5]} ${row[1]}`).includes(word)));
  }, [newest, season, competition, show, text]);
  const goals = found.reduce((sum, row) => sum + row[7], 0);
  const change = (apply: () => void) => { apply(); setLimit(STEP); };

  return (
    <section aria-label="Matches">
      <div className="match-filters">
        <label><span className="label">Opponent or team</span>
          <input type="search" value={text} autoComplete="off" onChange={(event) => change(() => setText(event.target.value))} />
        </label>
        <label><span className="label">Season</span>
          <select value={season} onChange={(event) => change(() => setSeason(event.target.value))}>
            <option value="">All seasons</option>
            {seasons.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label><span className="label">Competition</span>
          <select value={competition} onChange={(event) => change(() => setCompetition(event.target.value))}>
            <option value="">All competitions</option>
            {competitions.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
      </div>
      <div className="bucket-tabs" role="group" aria-label="Goals in the match">
        {SHOW.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={show === id} onClick={() => change(() => setShow(id))}>{label}</button>
        ))}
      </div>
      <p className="bucket-count" role="status">{found.length ? `${pluralise(found.length, "match")}, ${pluralise(goals, "goal")}` : "No match fits those filters."}</p>
      <ol className="match-list">
        {found.slice(0, limit).map(([slug, date, opponent, comp, , , result, scored, assisted]) => (
          <li key={slug}>
            <Link href={path(`/match/${slug}`)} prefetch={false}>
              <span className="period-goal-main"><b>{opponent}</b><small>{prettyDate(date)} · {comp}</small></span>
              <span className="match-list-side">
                <b>{result || "—"}</b>
                <small className={scored || assisted ? `name-${player}` : undefined}>
                  {[scored ? pluralise(scored, "goal") : "", assisted ? pluralise(assisted, "assist") : ""].filter(Boolean).join(", ") || "No goal"}
                </small>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      {found.length > limit ? <button type="button" className="bucket-more" onClick={() => setLimit(limit + 100)}>Show more ({int(found.length - limit)} left)</button> : null}
    </section>
  );
}
