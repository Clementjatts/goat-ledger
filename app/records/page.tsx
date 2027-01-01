"use client";

import { useMemo, useState } from "react";
import { RecordStrip } from "@/components/ChartFigures";
import { ShareControl } from "@/components/ShareControl";
import { LEDGER_PAGE_SIZE, LedgerPager, LedgerStage, PageRail, useLedgerPage } from "@/components/LedgerPager";
import { records, viewStats, PLAYER_META, PLAYER_ORDER, type PlayerId } from "@/lib/data";
import { coverageLine } from "@/lib/stats";
import { RETRIEVED_ON } from "@/lib/site";

export default function Page() {
  const [player, setPlayer] = useState<PlayerId>("ronaldo");
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const pack = records.players[player];
  const items = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return pack.items.filter((item) => !needle || `${item.section} ${item.text}`.toLowerCase().includes(needle));
  }, [pack.items, query]);
  const sections = useMemo(() => [...new Set(pack.items.map((item) => item.section))], [pack.items]);
  // The players' groups differ, so a group the new player lacks falls back to all.
  const pick = (id: PlayerId) => {
    setPlayer(id);
    if (!records.players[id].items.some((item) => item.section === section)) setSection("all");
  };
  const visible = useMemo(
    () => items.filter((item) => section === "all" || item.section === section),
    [items, section],
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / LEDGER_PAGE_SIZE));
  const paging = useLedgerPage(`${player}|${section}|${query}`, pageCount, true);
  const slice = visible.slice(paging.start, paging.start + LEDGER_PAGE_SIZE);
  return (
    <div className="frame page">
      <p className="kicker">Records</p>
      <div className="section-head">
        <h2>Records held</h2>
        <div className="section-tools">
          <ShareControl cardId="appearances" pathname="/records" />
        <div className="toggles">
          {PLAYER_ORDER.map((id) => (
            <button key={id} type="button" aria-pressed={player === id} onClick={() => pick(id)}>{PLAYER_META[id].short}</button>
          ))}
        </div>
        </div>
      </div>
      <div className="scoreboard">
        {PLAYER_ORDER.map((id) => (
          <article key={id} className={`dash-card ${id}`}>
            <p className="kicker">{PLAYER_META[id].short}</p>
            <b>{records.players[id].items.length}</b>
            <span>Quoted record lines</span>
          </article>
        ))}
      </div>
      <label className="records-pick">
        <span className="label">Group</span>
        <select value={section} onChange={(event) => setSection(event.target.value)}>
          <option value="all">All records</option>
          {sections.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <div className="records-layout">
        <nav className="cat-rail" aria-label="Record sections">
          <button type="button" aria-pressed={section === "all"} onClick={() => setSection("all")}>All</button>
          {sections.map((name) => (
            <button key={name} type="button" aria-pressed={section === name} onClick={() => setSection(name)}>{name}</button>
          ))}
        </nav>
        <div data-ledger-root="">
          <LedgerPager noun="Records" page={paging.page} pageCount={pageCount} total={visible.length} onPage={paging.go} pagerRef={paging.pagerRef} />
          <PageRail rows={visible} page={paging.page} pageCount={pageCount} onPage={paging.go} />
          <LedgerStage page={paging.page} rows={slice} rowKey={(item) => `${item.section}-${item.text}`}>
            {({ rows }) => (
              <div className="record-grid">
                {rows.map((item) => {
                  const badge = item.text.match(/:\s*([\d,]+(?:\.\d+)?)/)?.[1] || "★";
                  return (
                    <article key={`${item.section}-${item.text}`} className={`record-tile ${player}`}>
                      <h3>{item.text.split(":")[0]}</h3>
                      {" "}
                      <b>{badge}</b>
                      {" "}
                      <p>{item.text}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </LedgerStage>
          <LedgerPager noun="Records" page={paging.page} pageCount={pageCount} total={visible.length} onPage={paging.go} compact />
        </div>
      </div>
      <details className="how-counted"><summary>How this is counted</summary>
      <p className="lede">{records.note}</p>
      <RecordStrip />
      <p className="stat-note">
        The figures above follow the goal switch. {coverageLine("ronaldo")} {coverageLine("messi")} Non-penalty goals: Ronaldo {viewStats.players.ronaldo.non_penalty}, Messi {viewStats.players.messi.non_penalty}. The sentences below are quoted from Wikipedia and do not change with the switch.
      </p>
      <p className="stat-note">
        {pack.updated ? `Wikipedia marks this section updated ${pack.updated}. Figures inside it can lag the ${RETRIEVED_ON} goal log. ` : `This section had no Updated template on the copy retrieved ${RETRIEVED_ON}. `}
        <a className="watch" href={pack.source_url}>Source ▸</a>
      </p>
      </details>
      <div className="filters">
        <input className="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records" aria-label="Search records" />
      </div>
    </div>
  );
}
