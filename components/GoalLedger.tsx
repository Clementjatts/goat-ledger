"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { int, num, prettyDate, score, teamShort } from "@/lib/format";
import { TeamChip } from "@/components/TeamChip";
import { FinishDonut } from "@/components/Dashboards";
import { path, RETRIEVED_ON } from "@/lib/site";
import { CountUp } from "@/components/CountUp";
import { LEDGER_PAGE_SIZE, LedgerPager, LedgerStage, PageRail, rowMotionStyle, useLedgerPage } from "@/components/LedgerPager";
import { Portrait } from "@/components/Portrait";
import { useStatView } from "@/components/StatView";
import { careerNumber, coverageLine, rateLabel } from "@/lib/stats";

type Goal = {
  number: number;
  date: string;
  team: string;
  opponent: string;
  competition: string;
  minute: string;
  type: string | null;
  type_simple: string;
  at_score: string | null;
  assisted_by: string | null;
  assist_status?: string;
  assist_note?: string;
  assist_disagreement?: boolean;
  assisted_by_alt?: string | null;
  season: string | null;
  scope: string;
  category: string;
  disputed: boolean;
  watch: { url: string; label: string };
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

export function GoalLedger({ player }: { player: PlayerId }) {
  const params = useSearchParams();
  const [rows, setRows] = useState<Goal[] | null>(null);
  const [error, setError] = useState("");
  const [club, setClub] = useState("all");
  const [side, setSide] = useState(params.get("side") || "all");
  const [competition, setCompetition] = useState("all");
  const [season, setSeason] = useState("all");
  const [type, setType] = useState(params.get("type") || "all");
  const [provider, setProvider] = useState(params.get("assistedBy") || "all");
  const [scope, setScope] = useState(params.get("scope") || "top_level");
  const [query, setQuery] = useState("");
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
  const filtered = useMemo(() => {
    if (!rows) return [];
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (scope === "top_level" && row.scope !== "top_level") return false;
      if (club !== "all" && row.team !== club) return false;
      if (side === "country" && row.team !== country) return false;
      if (side === "club" && row.team === country) return false;
      if (competition !== "all" && row.competition !== competition) return false;
      if (season !== "all" && row.season !== season) return false;
      if (basis === "np" && row.type_simple === "penalty") return false;
      if (type !== "all" && row.type_simple !== type) return false;
      if (provider !== "all" && fold(row.assisted_by) !== fold(provider)) return false;
      if (!needle) return true;
      return fold(`${row.opponent} ${row.competition} ${row.team} ${row.date} ${row.assisted_by || ""}`).includes(fold(needle));
    });
  }, [rows, club, side, competition, season, type, provider, scope, query, country, basis]);

  const resetKey = [player, club, side, competition, season, type, provider, scope, query, basis].join("|");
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
  const clubs = useMemo(() => unique(rows?.filter((row) => row.team !== country).map((row) => row.team) ?? []), [rows, country]);
  const competitions = useMemo(() => unique(rows?.map((row) => row.competition) ?? []), [rows]);
  const seasons = useMemo(() => unique(rows?.map((row) => row.season || "") ?? []).filter(Boolean), [rows]);
  const providers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows ?? []) {
      if (row.scope === "top_level" && row.assisted_by) counts.set(row.assisted_by, (counts.get(row.assisted_by) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [rows]);
  const bar = player === "ronaldo" ? "var(--oxblood)" : "var(--slate)";

  if (error) return <p className="loading">{error}</p>;
  if (!rows) return <p className="loading">Opening the ledger…</p>;

  const seasonCounts = countBy(filtered, (row) => row.season || "—");
  const typeCounts = TYPES.map((key) => ({ key, label: TYPE_LABEL[key], value: filtered.filter((row) => row.type_simple === key).length })).filter((item) => item.value > 0);
  const displayNo = (row: Goal) => (scope === "top_level" ? scopeNo.get(row.number) ?? row.number : row.number);
  const seasonMax = Math.max(1, ...seasonCounts.map((item) => item.value));
  const typeMax = Math.max(1, ...typeCounts.map((item) => item.value));

  return (
    <div className={`frame page tone-${player}`} data-ledger-root>
      <p className="kicker">The ledger · {PLAYER_META[player].name}</p>
      <div className="ledger-top">
        <div className="ledger-ident">
          <Portrait player={player} size={84} />
          <div>
          <h1 className="ledger-title">Every Goal, Counted.</h1>
          <p className="lede">Sourced, dated and watchable. Data accurate to {RETRIEVED_ON}.</p>
          <p className="toggles" style={{ marginTop: 14 }}>
            <Link href={path("/goals/ronaldo")} aria-current={player === "ronaldo" ? "page" : undefined}>Ronaldo</Link>
            <Link href={path("/goals/messi")} aria-current={player === "messi" ? "page" : undefined}>Messi</Link>
            <button type="button" aria-pressed={scope === "top_level"} onClick={() => setScope("top_level")}>Top-level</button>
            <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>All recorded</button>
          </p>
          </div>
        </div>
        <div className="ledger-count">
          <b><CountUp value={filtered.length} /></b>
          {" "}
          <div className="label">Goals logged</div>
        </div>
      </div>
      <div className="filters">
        <select className="chip" aria-label="Club" value={club} onChange={(event) => { setClub(event.target.value); setSide("all"); }}>
          <option value="all">Club</option>
          {clubs.map((name) => <option key={name} value={name}>{teamShort(name)}</option>)}
        </select>
        <select className="chip" aria-label="Country" value={side} onChange={(event) => { setSide(event.target.value); setClub("all"); }}>
          <option value="all">Country</option>
          <option value="country">{country}</option>
          <option value="club">Club matches only</option>
        </select>
        <select className="chip" aria-label="Competition" value={competition} onChange={(event) => setCompetition(event.target.value)}>
          <option value="all">Competition</option>
          {competitions.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <select className="chip" aria-label="Season" value={season} onChange={(event) => setSeason(event.target.value)}>
          <option value="all">Season</option>
          {seasons.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <select className="chip" aria-label="Goal type" value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">Goal type</option>
          {TYPES.map((name) => <option key={name} value={name}>{TYPE_LABEL[name]}</option>)}
        </select>
        <select className="chip" aria-label="Assisted by" value={provider} onChange={(event) => setProvider(event.target.value)}>
          <option value="all">Assisted by</option>
          {providers.map(([name, count]) => <option key={name} value={name}>{name} ({count})</option>)}
        </select>
        <input className="search" placeholder="Search opponent or assister" aria-label="Search opponent or assister" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <p className="stat-note">
        {scope === "top_level"
          ? "No. counts top-level goals in order, 1 through the full top-level total. Filters keep that number."
          : "No. is the place in the full Transfermarkt log, including youth and reserve goals."}
        {basis === "np" ? " Non-penalty is on, so penalty rows are hidden." : ""}
        {scope === "top_level"
          ? ` Career ${basis === "np" ? "non-penalty " : ""}${rateLabel(rate)}: ${rate === "total" ? int(careerNumber(player, basis, rate) ?? 0) : num(careerNumber(player, basis, rate))}. ${coverageLine(player)} The rate is the whole top-level career, not the rows left after the filters.`
          : " Per 90 and per match on the switch are the top-level career, not this wider list."}
      </p>
      <LedgerPager noun="Goals" page={paging.page} pageCount={pageCount} total={filtered.length} onPage={paging.go} pagerRef={paging.pagerRef} />
      <div className="ledger-layout">
        <div className="table-wrap has-stack">
          <PageRail rows={filtered} page={paging.page} pageCount={pageCount} onPage={paging.go} />
          <LedgerStage page={paging.page} rows={slice} rowKey={(row) => String(row.number)}>
            {(view) => (
              <>
                <table className="ledger-table">
                  <GoalCols />
                  <thead>
                    <tr>
                      <th>No.</th><th>Date</th><th>Team</th><th>Competition</th><th>Opponent</th><th>Min</th><th>Type</th><th>Score</th><th>Assisted by</th><th>Watch</th>
                    </tr>
                  </thead>
                  <tbody className={view.phase === "idle" ? undefined : `ledger-motion is-${view.phase}`} data-dir={view.dir}>
                    {view.rows.map((row, index) => (
                      <tr key={row.number} style={view.phase === "in" ? rowMotionStyle(index) : undefined}>
                        <td>{displayNo(row)}</td>
                        <td>{prettyDate(row.date)}</td>
                        <td title={row.team}><TeamChip name={row.team} tone={player} /></td>
                        <td title={row.competition}>{row.competition}{row.disputed ? " †" : ""}</td>
                        <td title={row.opponent}><TeamChip name={row.opponent} tone={player} /></td>
                        <td>{row.minute}</td>
                        <td><span className={`type-badge type-${row.type_simple}`}>{TYPE_LABEL[row.type_simple] || row.type || "—"}</span></td>
                        <td>{score(row.at_score)}</td>
                        <td title={row.assist_note || undefined} aria-label={row.assist_status === "not_recorded" ? "not recorded by source" : undefined}>{assistLabel(row)}{row.assist_disagreement ? " †" : ""}</td>
                        <td><a className="watch" href={row.watch.url} target="_blank" rel="noreferrer">Search</a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ol className={view.phase === "idle" ? "ledger-stack" : `ledger-stack ledger-motion is-${view.phase}`} data-dir={view.dir}>
                  {view.rows.map((row, index) => (
                    <li key={row.number} style={view.phase === "in" ? rowMotionStyle(index) : undefined}>
                      <div className="stack-top">
                        <span className="stack-no">{displayNo(row)} · {prettyDate(row.date)}</span>
                        <a className="watch" href={row.watch.url} target="_blank" rel="noreferrer">Search</a>
                      </div>
                      <div className="stack-mid"><span>{teamShort(row.team)}</span><span>{row.competition}{row.disputed ? " †" : ""}</span></div>
                      <div className="stack-bot"><span>{teamShort(row.opponent)} · {row.minute} · {TYPE_LABEL[row.type_simple] || "—"} · {score(row.at_score)}</span><span title={row.assist_note || undefined} aria-label={row.assist_status === "not_recorded" ? "not recorded by source" : undefined}>{assistLabel(row)}</span></div>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </LedgerStage>
          {filtered.length === 0 ? <p className="loading">No goals match these filters.</p> : null}
          <LedgerPager noun="Goals" page={paging.page} pageCount={pageCount} total={filtered.length} onPage={paging.go} compact />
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
          <p className="stat-note">Watch opens a YouTube search built from the player, opponent, competition and date. It is not a specific video. † Arab Club Champions Cup, included in the top-level total and flagged because some databases leave it out.</p>
        </aside>
      </div>
    </div>
  );
}

function GoalCols() {
  return (
    <colgroup>
      <col className="col-no" /><col className="col-date" /><col /><col /><col /><col className="col-min" /><col className="col-type" /><col className="col-score" /><col /><col className="col-watch" />
    </colgroup>
  );
}

function fold(value: string | null | undefined): string {
  return (value || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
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
