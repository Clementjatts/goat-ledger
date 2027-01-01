"use client";

import Link from "next/link";
import { useMemo, useRef } from "react";
import { scrollBelowHeader } from "@/components/LedgerPager";
import { Pager } from "@/components/Pager";
import { useListState } from "@/components/useListState";
import { int, pluralise, prettyDate } from "@/lib/format";
import { PAGE_SIZE, pagesFor } from "@/lib/paging";
import { path } from "@/lib/site";

/** [page, date, opponent, competition, season, team, score, goals, assists] */
export type MatchRow = [string, string, string, string, string, string, string, number, number];

const SHOW: [string, string][] = [["all", "All"], ["scored", "Scored"], ["blank", "No goal"], ["hat-trick", "Three or more"]];
const CAREER = "all";
/** An empty season means none was picked: the newest, or the whole career once a filter is on. */
const DEFAULTS = { q: "", competition: "", show: "all", season: "" };
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const goalsIn = (rows: MatchRow[]) => rows.reduce((sum, row) => sum + row[7], 0);

export function MatchExplorer({ rows, player }: { rows: MatchRow[]; player: "ronaldo" | "messi" }) {
  const [state, update] = useListState(DEFAULTS);
  const { q, competition, show } = state;
  const results = useRef<HTMLDivElement>(null);

  const seasons = useMemo(() => {
    const groups = new Map<string, MatchRow[]>();
    for (const row of rows) groups.set(row[4], [...(groups.get(row[4]) ?? []), row]);
    return [...groups].reverse();
  }, [rows]);
  const longest = Math.max(...seasons.map(([, games]) => games.length));
  const competitions = useMemo(() => [...new Set(rows.map((row) => row[3]))].sort((a, b) => a.localeCompare(b)), [rows]);
  const matching = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    return new Set(rows.filter((row) =>
      (!competition || row[3] === competition)
      && (show === "scored" ? row[7] > 0 : show === "blank" ? row[7] === 0 : show === "hat-trick" ? row[7] > 2 : true)
      && words.every((word) => fold(`${row[2]} ${row[5]} ${row[1]}`).includes(word))));
  }, [rows, competition, show, q]);

  const filtered = Boolean(q.trim() || competition || show !== "all");
  const known = state.season === CAREER || seasons.some(([name]) => name === state.season);
  const season = known ? state.season : filtered ? CAREER : seasons[0][0];
  const place = seasons.findIndex(([name]) => name === season);
  const older = place < 0 ? undefined : seasons[place + 1]?.[0];
  const newer = place < 0 ? undefined : seasons[place - 1]?.[0];
  const found = useMemo(
    () => rows.filter((row) => matching.has(row) && (season === CAREER || row[4] === season)).reverse(),
    [rows, matching, season],
  );
  const pageCount = pagesFor(found.length);
  const page = Math.min(state.page, pageCount);
  const start = (page - 1) * PAGE_SIZE;
  const go = (patch: Parameters<typeof update>[0]) => { update(patch); scrollBelowHeader(results.current, true); };

  return (
    <div className={`match-browser tone-${player}`}>
      <section className="career-map" aria-labelledby="career-map-head">
        <div className="career-map-head">
          <h2 id="career-map-head">Career map</h2>
          <button type="button" aria-pressed={season === CAREER} onClick={() => go({ season: CAREER })}>Whole career</button>
        </div>
        <p className="stat-note">Each bar is a match, and the number is his goals. Pick a season to open it.</p>
        <p className="career-key" aria-hidden="true"><i />No goal<i className="g1" />One<i className="g2" />Two<i className="g3" />Three or more</p>
        <ol>
          {seasons.map(([name, games]) => {
            const hits = games.filter((row) => matching.has(row));
            return (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={season === name}
                  aria-label={`${name}: ${pluralise(hits.length, "match")}, ${pluralise(goalsIn(hits), "goal")}`}
                  onClick={() => go({ season: name })}
                >
                  <span>{name}</span>
                  <span className="career-strip" style={{ gridTemplateColumns: `repeat(${longest}, minmax(0, 1fr))` }}>
                    {games.map((row) => <i key={row[0]} className={matching.has(row) ? `g${Math.min(row[7], 3)}` : "off"} />)}
                  </span>
                  <b>{int(goalsIn(hits))}</b>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-label="Matches">
        <div className="match-filters">
          <label><span className="label">Opponent or team</span>
            <input type="search" value={q} autoComplete="off" onChange={(event) => update({ q: event.target.value })} />
          </label>
          <label><span className="label">Competition</span>
            <select value={competition} onChange={(event) => update({ competition: event.target.value })}>
              <option value="">All competitions</option>
              {competitions.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
        </div>
        <div className="bucket-tabs" role="group" aria-label="Goals in the match">
          {SHOW.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={show === id} onClick={() => update({ show: id })}>{label}</button>
          ))}
        </div>
        <div className="match-season" ref={results}>
          <h2>{season === CAREER ? "Whole career" : season}</h2>
          {place < 0 ? null : (
            <div>
              <button type="button" disabled={!older} aria-label={older ? `Previous season, ${older}` : "Previous season"} onClick={() => update({ season: older })}><span aria-hidden="true">←</span>{older}</button>
              <button type="button" disabled={!newer} aria-label={newer ? `Next season, ${newer}` : "Next season"} onClick={() => update({ season: newer })}>{newer}<span aria-hidden="true">→</span></button>
            </div>
          )}
        </div>
        <p className="bucket-count" role="status">
          {found.length ? `${pluralise(found.length, "match")}, ${pluralise(goalsIn(found), "goal")}${pageCount > 1 ? `. Showing ${int(start + 1)} to ${int(Math.min(start + PAGE_SIZE, found.length))}` : ""}` : "No match fits those filters."}
        </p>
        <ol className="match-list">
          {found.slice(start, start + PAGE_SIZE).map(([slug, date, opponent, comp, , , result, scored, assisted]) => (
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
        <Pager label="Match pages" page={page} pageCount={pageCount} onPage={(next) => go({ page: next })} />
      </section>
    </div>
  );
}
