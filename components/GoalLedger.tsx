"use client";

import { useEffect, useMemo, useState } from "react";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { int, metres, num, pluralise, prettyDate, score, teamShort } from "@/lib/format";
import { TeamChip } from "@/components/TeamChip";
import { FinishDonut } from "@/components/Dashboards";
import { LedgerFilters } from "@/components/LedgerFilters";
import { useLedgerQuery } from "@/components/useLedgerQuery";
import { filterLedgerRows, serializeLedgerQuery, sortLedgerRows, type LedgerSort } from "@/lib/ledger-query.mjs";
import Link from "next/link";
import { path, RETRIEVED_ON } from "@/lib/site";
import { CountUp } from "@/components/CountUp";
import { LEDGER_PAGE_SIZE, LedgerPager, LedgerStage, PageRail, rowMotionStyle, useLedgerPage } from "@/components/LedgerPager";
import { Portrait } from "@/components/Portrait";
import { useStatView } from "@/components/StatView";
import { careerNumber, coverageLine, rateLabel } from "@/lib/stats";
import { LedgerScope } from "@/components/LedgerScope";
import { DistanceCredit } from "@/components/DistanceCredit";
import { ShotMap } from "@/components/ShotMap";
import { ViewControls } from "@/components/ViewControls";
import { VideoCoverage } from "@/components/VideoCoverage";
import { WatchMark, type Watch } from "@/components/WatchMark";

type Goal = {
  number: number;
  date: string;
  team: string;
  opponent: string;
  competition: string;
  minute: string;
  type: string | null;
  type_simple: string;
  distance_m: number | null;
  shot_x: number | null;
  shot_y: number | null;
  at_score: string | null;
  assisted_by: string | null;
  assist_status?: string;
  assist_note?: string;
  assist_disagreement?: boolean;
  assisted_by_alt?: string | null;
  season: string | null;
  venue: string | null;
  scope: string;
  category: string;
  disputed: boolean;
  watch: Watch;
};

const TYPES = ["left", "right", "header", "penalty", "free_kick", "other", "not_reported"];
const TYPE_LABEL: Record<string, string> = {
  left: "Left",
  right: "Right",
  header: "Header",
  penalty: "Pen.",
  free_kick: "FK",
  other: "Other",
  not_reported: "—",
};

// The Distance header steps through these: longest first, shortest first, back to date order.
const NEXT_SORT: Record<LedgerSort, LedgerSort> = { "": "longest", longest: "shortest", shortest: "" };
const SORT_LABEL: Record<LedgerSort, string> = { "": "Date order", longest: "Longest first", shortest: "Shortest first" };

function SortArrow({ sort }: { sort: LedgerSort }) {
  return <span className={sort ? "sort-arrow is-on" : "sort-arrow"} aria-hidden="true">{sort === "longest" ? "↓" : sort === "shortest" ? "↑" : "↕"}</span>;
}

export function GoalLedger({ player }: { player: PlayerId }) {
  const [rows, setRows] = useState<Goal[] | null>(null);
  const [error, setError] = useState("");
  const { query, update, clear } = useLedgerQuery();
  const { basis, rate } = useStatView();

  useEffect(() => {
    let cancel = false;
    fetch(`/data/goals-${player}.json`)
      .then((response) => {
        if (!response.ok) throw new Error("The goal log did not load.");
        return response.json();
      })
      .then((data: Goal[]) => {
        if (!cancel) setRows(data);
      })
      .catch((reason: Error) => {
        if (!cancel) setError(reason.message);
      });
    return () => {
      cancel = true;
    };
  }, [player]);

  const country = PLAYER_META[player].country;
  const scope = query.scope;
  const filtered = useMemo(
    () => sortLedgerRows(filterLedgerRows(rows ?? [], query, { country, basis, kind: "goal" }), query.sort),
    [rows, query, country, basis],
  );

  const resetKey = [player, serializeLedgerQuery(query), basis].join("|");
  const pageCount = Math.max(1, Math.ceil(filtered.length / LEDGER_PAGE_SIZE));
  const paging = useLedgerPage(resetKey, pageCount, rows !== null);
  const slice = filtered.slice(paging.start, paging.start + LEDGER_PAGE_SIZE);

  const scopeNo = useMemo(() => {
    const map = new Map<number, number>();
    let index = 0;
    for (const row of rows ?? []) {
      if (row.scope === "top_level") map.set(row.number, ++index);
    }
    return map;
  }, [rows]);
  const scoped = useMemo(
    () => (rows ?? []).filter((row) => scope === "all" || row.scope === "top_level"),
    [rows, scope],
  );
  const teams = useMemo(() => {
    const names = unique(scoped.map((row) => row.team));
    return names.sort((a, b) => (a === country ? -1 : b === country ? 1 : a.localeCompare(b, "en")));
  }, [scoped, country]);
  const competitions = useMemo(() => unique(scoped.map((row) => row.competition)), [scoped]);
  const seasons = useMemo(() => unique(scoped.map((row) => row.season || "")).filter(Boolean), [scoped]);
  const opponents = useMemo(() => unique(scoped.map((row) => row.opponent)), [scoped]);
  const providers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of scoped) {
      if (row.assisted_by) counts.set(row.assisted_by, (counts.get(row.assisted_by) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"));
  }, [scoped]);
  const bar = player === "ronaldo" ? "var(--oxblood)" : "var(--slate)";

  if (error) return <p className="loading">{error}</p>;
  if (!rows) return <p className="loading">Opening the ledger…</p>;

  const seasonCounts = countBy(filtered, (row) => row.season || "—");
  const typeCounts = TYPES.map((key) => ({ key, label: TYPE_LABEL[key], value: filtered.filter((row) => row.type_simple === key).length })).filter((item) => item.value > 0);
  const displayNo = (row: Goal) => (scope === "top_level" ? scopeNo.get(row.number) ?? row.number : row.number);
  // Top-level rows open their own page, /goal/<player>-<career number>/.
  const goalNo = (row: Goal) => {
    const career = scopeNo.get(row.number);
    if (row.scope !== "top_level" || !career) return displayNo(row);
    return <Link href={path(`/goal/${player}-${career}`)} className="goal-no-link" aria-label={`Goal ${career}: page for this goal`}>{displayNo(row)}</Link>;
  };
  const seasonMax = Math.max(1, ...seasonCounts.map((item) => item.value));
  const typeMax = Math.max(1, ...typeCounts.map((item) => item.value));

  return (
    <div className={`frame page tone-${player}`} data-ledger-root>
      <ViewControls />
      <p className="kicker">The ledger · {PLAYER_META[player].name}</p>
      <div className="ledger-top">
        <div className="ledger-ident">
          <Portrait player={player} size={84} />
          <div>
          <h1 className="ledger-title">Every Goal, Counted.</h1>
          <p className="lede">Sourced, dated and watchable. Data accurate to {RETRIEVED_ON}.</p>
          <LedgerScope player={player} kind="goals" query={serializeLedgerQuery(query)} scope={scope} onScope={(next) => update({ scope: next })} />
          </div>
        </div>
        <div className="ledger-count">
          <b><CountUp value={filtered.length} /></b>
          {" "}
          <div className="label">Goals logged</div>
        </div>
      </div>
      <VideoCoverage />
      <LedgerFilters
        query={query}
        onChange={update}
        onClear={clear}
        competitions={competitions}
        seasons={seasons}
        teams={teams}
        opponents={opponents}
        types={TYPES.filter((key) => scoped.some((row) => row.type_simple === key)).map((key) => ({
          value: key,
          label: key === "not_reported" ? "Not reported" : key === "penalty" ? "Penalty" : key === "free_kick" ? "Free kick" : TYPE_LABEL[key],
        }))}
        people={providers.map(([name, count]) => ({ value: name, label: `${name} · ${count}` }))}
        peopleLabel="Assisted by"
        peopleKey="assistedBy"
        showMinute
        showDistance
        showType
        result={pluralise(filtered.length, "goal")}
        tone={player}
      />
      <ShotMap player={player} rows={rows} query={query} basis={basis} careerNo={scopeNo} onChange={update} />
      <p className="stat-note">
        {scope === "top_level"
          ? "No. counts top-level goals in order, 1 through the full top-level total, and opens that goal’s own page. Filters keep that number."
          : "No. is the place in the full Transfermarkt log, including youth and reserve goals."}
        {basis === "np" ? " Non-penalty is on, so penalty rows are hidden." : ""}
        {scope === "top_level"
          ? ` Career ${basis === "np" ? "non-penalty " : ""}${rateLabel(rate)}: ${rate === "total" ? int(careerNumber(player, basis, rate) ?? 0) : num(careerNumber(player, basis, rate))}. ${coverageLine(player)} The rate is the whole top-level career, not the rows left after the filters.`
          : " Per 90 and per match on the switch are the top-level career, not this wider list."}
        {" "}The filters live in the address, so this view can be shared. A minute range counts stoppage as added time, so 90'+5 is minute 95.
      </p>
      <LedgerPager noun="Goals" page={paging.page} pageCount={pageCount} total={filtered.length} onPage={paging.go} pagerRef={paging.pagerRef} />
      <div className="ledger-layout">
        <div className="table-wrap has-stack">
          {query.sort ? null : <PageRail rows={filtered} page={paging.page} pageCount={pageCount} onPage={paging.go} />}
          <button type="button" className="stack-sort" aria-pressed={Boolean(query.sort)} onClick={() => update({ sort: NEXT_SORT[query.sort] })}>
            Sort: {SORT_LABEL[query.sort]} <SortArrow sort={query.sort} />
          </button>
          <LedgerStage page={paging.page} rows={slice} rowKey={(row) => String(row.number)}>
            {(view) => (
              <>
                <table className="ledger-table">
                  <GoalCols />
                  <thead>
                    <tr>
                      <th>No.</th><th>Date</th><th>Team</th><th>Competition</th><th>Opponent</th><th>Min</th><th>Type</th>
                      <th aria-sort={query.sort === "longest" ? "descending" : query.sort === "shortest" ? "ascending" : "none"}>
                        <button type="button" className="th-sort" title={`Sorted by ${SORT_LABEL[query.sort].toLowerCase()}. Next: ${SORT_LABEL[NEXT_SORT[query.sort]].toLowerCase()}`} onClick={() => update({ sort: NEXT_SORT[query.sort] })}>
                          Distance <SortArrow sort={query.sort} />
                        </button>
                      </th>
                      <th>Score</th><th>Assisted by</th><th>Watch</th>
                    </tr>
                  </thead>
                  <tbody className={view.phase === "idle" ? undefined : `ledger-motion is-${view.phase}`} data-dir={view.dir}>
                    {view.rows.map((row, index) => (
                      <tr key={row.number} style={view.phase === "in" ? rowMotionStyle(index) : undefined}>
                        <td>{goalNo(row)}</td>
                        <td>{prettyDate(row.date)}</td>
                        <td title={row.team}><TeamChip name={row.team} tone={player} /></td>
                        <td title={row.competition}>{row.competition}{row.disputed ? " †" : ""}</td>
                        <td title={row.opponent}><TeamChip name={row.opponent} tone={player} /></td>
                        <td>{row.minute}</td>
                        <td><span className={`type-badge type-${row.type_simple}`}>{TYPE_LABEL[row.type_simple] || row.type || "—"}</span></td>
                        <td title={row.distance_m == null ? "Not recorded" : undefined} aria-label={row.distance_m == null ? "Distance not recorded" : undefined}>{metres(row.distance_m)}</td>
                        <td>{score(row.at_score)}</td>
                        <td title={row.assist_note || undefined} aria-label={row.assist_status === "not_recorded" ? "not recorded by source" : undefined}>{assistLabel(row)}{row.assist_disagreement ? " †" : ""}</td>
                        <td><WatchMark watch={row.watch} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ol className={view.phase === "idle" ? "ledger-stack" : `ledger-stack ledger-motion is-${view.phase}`} data-dir={view.dir}>
                  {view.rows.map((row, index) => (
                    <li key={row.number} style={view.phase === "in" ? rowMotionStyle(index) : undefined}>
                      <div className="stack-top">
                        <span className="stack-no">{goalNo(row)} · {prettyDate(row.date)}</span>
                        <WatchMark watch={row.watch} />
                      </div>
                      <div className="stack-mid"><span>{teamShort(row.team)}</span><span>{row.competition}{row.disputed ? " †" : ""}</span></div>
                      <div className="stack-bot"><span>{teamShort(row.opponent)} · {row.minute} · {TYPE_LABEL[row.type_simple] || "—"}{row.distance_m == null ? "" : ` · ${metres(row.distance_m)}`} · {score(row.at_score)}</span><span title={row.assist_note || undefined} aria-label={row.assist_status === "not_recorded" ? "not recorded by source" : undefined}>{assistLabel(row)}</span></div>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </LedgerStage>
          {filtered.length === 0 ? <p className="loading">No goals match these filters.</p> : null}
          <LedgerPager noun="Goals" page={paging.page} pageCount={pageCount} total={filtered.length} onPage={paging.go} compact />
          <DistanceCredit />
        </div>
        <aside>
          <div className="dash-card">
            <h3>Finish</h3>
            <FinishDonut player={player} />
          </div>
          <div className="side-chart">
            <h3>Goals by season</h3>
            <div className="season-bars" style={{ ["--bar" as string]: bar }}>
              {seasonCounts.map((item) => (
                <span key={item.key} title={`${item.key}: ${item.value}`} style={{ height: `${(item.value / seasonMax) * 100}%` }} />
              ))}
            </div>
            <div className="season-axis">
              <span>{seasonCounts[0]?.key}</span>
              <span>{seasonCounts[Math.floor(seasonCounts.length / 2)]?.key}</span>
              <span>{seasonCounts[seasonCounts.length - 1]?.key}</span>
            </div>
          </div>
          <div className="side-chart">
            <h3>By goal type</h3>
            {typeCounts.map((item) => (
              <div className="bar-row" key={item.key}>
                <span>{item.label}</span>
                <div className="bar-track"><i style={{ width: `${(item.value / typeMax) * 100}%`, background: bar }} /></div>
                <span>{item.value}</span>
              </div>
            ))}
          </div>
          <p className="stat-note">Watch opens the matched video in a new tab. A row without one says “No verified video”. † Arab Club Champions Cup, included in the top-level total and flagged because some databases leave it out.</p>
        </aside>
      </div>
    </div>
  );
}

function GoalCols() {
  return (
    <colgroup>
      <col className="col-no" /><col className="col-date" /><col /><col /><col /><col className="col-min" /><col className="col-type" /><col className="col-dist" /><col className="col-score" /><col /><col className="col-watch" />
    </colgroup>
  );
}

function assistLabel(row: Goal): string {
  if (row.assist_status === "named" && row.assisted_by) return row.assisted_by;
  if (row.assist_status === "penalty") return "Penalty";
  if (row.assist_status === "free_kick") return "Direct FK";
  if (row.assist_status === "solo") return "Solo";
  return "—";
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function countBy(rows: Goal[], key: (row: Goal) => string) {
  const map = new Map<string, number>();
  for (const row of rows) map.set(key(row), (map.get(key(row)) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, value]) => ({ key: name, value }));
}
