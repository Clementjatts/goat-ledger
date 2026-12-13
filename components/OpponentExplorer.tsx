"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { OpponentName, SideLine } from "@/components/OpponentMirror";
import { MethodNote } from "@/components/MethodNote";
import { pluralise } from "@/lib/format";
import { path } from "@/lib/site";
import { filterOpponents, OPPONENT_COVERAGE, OPPONENT_NORMALISATION, sortOpponents, type OpponentCoverage, type OpponentRow } from "@/lib/opponents.mjs";

const SORTS: [string, string, "asc" | "desc"][] = [
  ["name", "Team", "asc"],
  ["ronaldo-goals", "Ronaldo goals", "desc"],
  ["ronaldo-assists", "Ronaldo assists", "desc"],
  ["ronaldo-appearances", "Ronaldo apps", "desc"],
  ["messi-goals", "Messi goals", "desc"],
  ["messi-assists", "Messi assists", "desc"],
  ["messi-appearances", "Messi apps", "desc"],
  ["total", "Total goals", "desc"],
];

export function OpponentExplorer({
  opponents,
  coverage,
}: {
  opponents: OpponentRow[];
  coverage: OpponentCoverage;
}) {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [sort, setSort] = useState(params.get("sort") || "total");
  const [dir, setDir] = useState<"asc" | "desc">(params.get("dir") === "asc" ? "asc" : "desc");
  const [shared, setShared] = useState(params.get("shared") === "1");

  function publish(next: { q: string; sort: string; dir: "asc" | "desc"; shared: boolean }) {
    const url = new URL(window.location.href);
    const set = (key: string, value: string, skip: string) => {
      if (!value || value === skip) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    };
    set("q", next.q.trim(), "");
    set("sort", next.sort, "total");
    set("dir", next.dir, next.sort === "name" ? "asc" : "desc");
    if (next.shared) url.searchParams.set("shared", "1");
    else url.searchParams.delete("shared");
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== current) history.replaceState(window.history.state, "", nextUrl);
  }

  const shown = useMemo(
    () => sortOpponents(filterOpponents(opponents, { q, shared }), sort, dir),
    [opponents, q, shared, sort, dir],
  );

  function chooseSort(nextSort: string, fallback: "asc" | "desc") {
    const nextDir = sort === nextSort ? (dir === "asc" ? "desc" : "asc") : fallback;
    setSort(nextSort);
    setDir(nextDir);
    publish({ q, sort: nextSort, dir: nextDir, shared });
  }

  const coverageText = `Ronaldo’s log has ${pluralise(coverage.ronaldo.matches, "match")} with a goal or an assist, out of ${pluralise(coverage.ronaldo.appearances, "appearance")}. Messi’s log has ${pluralise(coverage.messi.matches, "match")} with a goal or an assist, out of ${pluralise(coverage.messi.appearances, "appearance")}. Both have faced ${pluralise(coverage.shared, "opponent")}. Matches with neither a goal nor an assist are not in the committed data, so these records are partial.`;

  return (
    <div className="frame page opp-page">
      <p className="kicker">Opponents</p>
      <div className="section-head"><h2>Every side they faced.</h2></div>
      <p className="lede">Ronaldo on the left, Messi on the right. Goals, assists and the matches that are actually in the logs.</p>
      <p className="coverage-note">{coverageText}</p>
      <div className="opp-tools">
        <input
          className="search"
          value={q}
          placeholder="Search opponents"
          aria-label="Search opponents"
          onChange={(event) => {
            setQ(event.target.value);
            publish({ q: event.target.value, sort, dir, shared });
          }}
        />
        <button
          type="button"
          className="filter-btn"
          aria-pressed={shared}
          onClick={() => {
            const next = !shared;
            setShared(next);
            publish({ q, sort, dir, shared: next });
          }}
        >
          Shared only
        </button>
        <p className="filter-result" aria-live="polite">{pluralise(shown.length, "opponent")}</p>
      </div>
      <div className="opp-sort" role="group" aria-label="Sort opponents">
        {SORTS.map(([id, label, fallback]) => (
          <button
            key={id}
            type="button"
            className={id.startsWith("ronaldo") ? "is-ronaldo" : id.startsWith("messi") ? "is-messi" : undefined}
            aria-pressed={sort === id}
            onClick={() => chooseSort(id, fallback)}
          >
            {label}{sort === id ? (dir === "asc" ? " ↑" : " ↓") : ""}
          </button>
        ))}
      </div>
      <div className="opp-legend" aria-hidden="true">
        <span className="is-ronaldo">Ronaldo</span>
        <span>Team</span>
        <span className="is-messi">Messi</span>
      </div>
      <ol className="opp-list">
        {shown.map((row) => (
          <li key={row.slug}>
            <Link href={path(`/opponents/${row.slug}`)} className={row.shared ? "opp-row is-shared" : "opp-row"}>
              <SideLine side={row.ronaldo} />
              {" "}
              <OpponentName row={row} />
              {" "}
              <SideLine side={row.messi} />
            </Link>
          </li>
        ))}
      </ol>
      {shown.length === 0 ? <p className="loading">No opponents match that search.</p> : null}
      <MethodNote>{`${OPPONENT_NORMALISATION} ${OPPONENT_COVERAGE}`}</MethodNote>
    </div>
  );
}
