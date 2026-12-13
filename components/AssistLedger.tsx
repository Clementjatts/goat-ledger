"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PLAYER_META, summary, type PlayerId } from "@/lib/data";
import viewStats from "@/data/generated/view-stats.json";
import { pluralise, prettyDate, teamShort } from "@/lib/format";
import { TeamChip } from "@/components/TeamChip";
import { LedgerFilters } from "@/components/LedgerFilters";
import { useLedgerQuery } from "@/components/useLedgerQuery";
import { PartnerStars } from "@/components/V6Features";
import { filterLedgerRows, serializeLedgerQuery } from "@/lib/ledger-query.mjs";
import { path, RETRIEVED_ON } from "@/lib/site";
import { CountUp } from "@/components/CountUp";
import { LEDGER_PAGE_SIZE, LedgerPager, LedgerStage, PageRail, rowMotionStyle, useLedgerPage } from "@/components/LedgerPager";
import { Portrait } from "@/components/Portrait";
import { VideoCoverage } from "@/components/VideoCoverage";
import { WatchMark, type Watch } from "@/components/WatchMark";

type Assist = {
  id: string;
  number: number;
  date: string;
  team: string;
  opponent: string;
  competition: string;
  round: string | null;
  season: string | null;
  venue: string | null;
  scope: string;
  assists_in_match: number;
  assist_index: number;
  scorer: string | null;
  scorer_status: string;
  scorer_note?: string;
  watch: Watch;
};

export function AssistLedger({ player }: { player: PlayerId }) {
  const [rows, setRows] = useState<Assist[] | null>(null);
  const [error, setError] = useState("");
  const { query, update, clear } = useLedgerQuery();

  useEffect(() => {
    let cancel = false;
    fetch(`/data/assists-${player}.json`)
      .then((response) => {
        if (!response.ok) throw new Error("The assist log did not load.");
        return response.json();
      })
      .then((data: Assist[]) => {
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
    () => filterLedgerRows(rows ?? [], query, { country, kind: "assist" }),
    [rows, query, country],
  );

  const resetKey = [player, serializeLedgerQuery(query)].join("|");
  const pageCount = Math.max(1, Math.ceil(filtered.length / LEDGER_PAGE_SIZE));
  const paging = useLedgerPage(resetKey, pageCount, rows !== null);
  const slice = filtered.slice(paging.start, paging.start + LEDGER_PAGE_SIZE);

  const scopeNo = useMemo(() => {
    const map = new Map<string, number>();
    let index = 0;
    for (const row of rows ?? []) {
      if (row.scope === "top_level") map.set(row.id, ++index);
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
  const scorers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of scoped) {
      if (row.scorer) counts.set(row.scorer, (counts.get(row.scorer) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"));
  }, [scoped]);
  if (error) return <p className="loading">{error}</p>;
  if (!rows) return <p className="loading">Opening the ledger…</p>;

  return (
    <div className={`frame page tone-${player}`} data-ledger-root>
      <p className="kicker">Assists · {PLAYER_META[player].name}</p>
      <div className="ledger-top">
        <div className="ledger-ident">
          <Portrait player={player} size={84} />
          <div>
          <h1 className="ledger-title">Every assist, counted.</h1>
          <p className="lede">The scorer is named when the Transfermarkt match report records it. Data accurate to {RETRIEVED_ON}.</p>
          <p className="toggles" style={{ marginTop: 14 }}>
            <Link href={path(`/assists/ronaldo/${serializeLedgerQuery(query)}`)} aria-current={player === "ronaldo" ? "page" : undefined}>Ronaldo</Link>
            <Link href={path(`/assists/messi/${serializeLedgerQuery(query)}`)} aria-current={player === "messi" ? "page" : undefined}>Messi</Link>
            <button type="button" aria-pressed={scope === "top_level"} onClick={() => update({ scope: "top_level" })}>Top-level</button>
            <button type="button" aria-pressed={scope === "all"} onClick={() => update({ scope: "all" })}>All recorded</button>
          </p>
          </div>
        </div>
        <div className="ledger-count">
          <b><CountUp value={filtered.length} /></b>
          {" "}
          <div className="label">Assists logged</div>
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
        people={scorers.map(([name, count]) => ({ value: name, label: `${name} · ${count}` }))}
        peopleLabel="Scorer"
        peopleKey="scorer"
        result={pluralise(filtered.length, "assist")}
        tone={player}
      />
      <p className="stat-note">
        {scope === "top_level"
          ? "No. counts top-level assists in order. The full-log index is what All recorded shows."
          : "No. is the place in the full Transfermarkt assist feed, including youth and reserve matches."}
        {" "}The filters live in the address, so this view can be shared.
      </p>
      <div className="dash-grid two">
        <article className="dash-card">
          <h3>Who scored them</h3>
          <ul className="partner-list">
            {summary.partners[player].top_scorers.slice(0, 8).map((star) => (
              <li key={star.name}><b>{star.name.slice(0, 1)}</b><span>{star.name}</span><strong>{star.count}</strong></li>
            ))}
          </ul>
        </article>
        <article className="dash-card">
          <h3>Partner map</h3>
          <PartnerStars player={player} />
        </article>
        <article className="dash-card span-2">
          <h3>Assists by competition</h3>
          <div className="rank-cols">
            {viewStats.by_competition[player].slice(0, 8).map((row) => {
              const maxAssists = Math.max(1, ...viewStats.by_competition[player].slice(0, 8).map((item) => item.assists));
              return (
                <div className="paired" key={row.key}>
                  <span>{row.label}</span>
                  <i className={player === "ronaldo" ? "ron" : "mes"} style={{ width: `${(row.assists / maxAssists) * 100}%` }} />
                  <b>{row.assists}</b>
                </div>
              );
            })}
          </div>
        </article>
      </div>
      <LedgerPager noun="Assists" page={paging.page} pageCount={pageCount} total={filtered.length} onPage={paging.go} pagerRef={paging.pagerRef} />
      <div className="table-wrap has-stack">
        <PageRail rows={filtered} page={paging.page} pageCount={pageCount} onPage={paging.go} />
        <LedgerStage page={paging.page} rows={slice} rowKey={(row) => row.id}>
          {(view) => (
            <>
              <table className="ledger-table">
                <AssistCols />
                <thead>
                  <tr>
                    <th>No.</th><th>Date</th><th>Team</th><th>Competition</th><th>Opponent</th><th>Round</th><th>In match</th><th>Scorer</th><th>Watch</th>
                  </tr>
                </thead>
                <tbody className={view.phase === "idle" ? undefined : `ledger-motion is-${view.phase}`} data-dir={view.dir}>
                  {view.rows.map((row, index) => (
                    <tr key={row.id} style={view.phase === "in" ? rowMotionStyle(index) : undefined}>
                      <td>{scope === "top_level" ? scopeNo.get(row.id) : row.number}</td>
                      <td>{prettyDate(row.date)}</td>
                      <td title={row.team}><TeamChip name={row.team} tone={player} /></td>
                      <td title={row.competition}>{row.competition}</td>
                      <td title={row.opponent}><TeamChip name={row.opponent} tone={player} /></td>
                      <td>{row.round || "—"}</td>
                      <td>{row.assist_index}/{row.assists_in_match}</td>
                      <td>{row.scorer ? row.scorer : <span title="not recorded by source" aria-label="not recorded by source">—</span>}</td>
                      <td><WatchMark watch={row.watch} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ol className={view.phase === "idle" ? "ledger-stack" : `ledger-stack ledger-motion is-${view.phase}`} data-dir={view.dir}>
                {view.rows.map((row, index) => (
                  <li key={row.id} style={view.phase === "in" ? rowMotionStyle(index) : undefined}>
                    <div className="stack-top">
                      <span className="stack-no">{scope === "top_level" ? scopeNo.get(row.id) : row.number} · {prettyDate(row.date)}</span>
                      <WatchMark watch={row.watch} />
                    </div>
                    <div className="stack-mid"><span>{teamShort(row.team)}</span><span>{row.competition}</span></div>
                    <div className="stack-bot"><span>{teamShort(row.opponent)} · {row.round || "—"} · {row.assist_index}/{row.assists_in_match}</span>{row.scorer ? <span>{row.scorer}</span> : <span title="not recorded by source" aria-label="not recorded by source">—</span>}</div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </LedgerStage>
        {filtered.length === 0 ? <p className="loading">No assists match these filters.</p> : null}
        <LedgerPager noun="Assists" page={paging.page} pageCount={pageCount} total={filtered.length} onPage={paging.go} compact />
      </div>
    </div>
  );
}

function AssistCols() {
  return (
    <colgroup>
      <col className="col-no" /><col className="col-date" /><col /><col /><col /><col /><col className="col-min" /><col /><col className="col-watch" />
    </colgroup>
  );
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "en"));
}
