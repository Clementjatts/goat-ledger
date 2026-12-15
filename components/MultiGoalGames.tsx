"use client";

import { useEffect, useMemo, useState } from "react";
import games from "@/data/generated/multi-goal-games.json";
import { MultiBoard } from "@/components/MultiBoard";
import { LEDGER_PAGE_SIZE, LedgerPager, LedgerStage, PageRail, useLedgerPage } from "@/components/LedgerPager";
import { Portrait } from "@/components/Portrait";
import { ShareControl } from "@/components/ShareControl";
import { TeamChip } from "@/components/TeamChip";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { noun, pluralise, prettyDate, score, teamShort } from "@/lib/format";
import { VideoCoverage } from "@/components/VideoCoverage";
import { WatchMark, type Watch } from "@/components/WatchMark";

type Kind = "brace" | "hat_trick" | "four_plus";
type Tab = Kind | "all";
type Scope = "top_level" | "all";

type Strike = {
  minute: string;
  type_simple: string;
  assist_status: string;
  assisted_by: string | null;
  assist_note?: string | null;
};

type Game = {
  player: PlayerId;
  date: string;
  season: string | null;
  age_years: number | null;
  team: string;
  opponent: string;
  competition: string;
  final_score: string | null;
  scope: string;
  kind: Kind;
  goals: number;
  strikes: Strike[];
  match_id: string;
  watch: Watch;
};

const TABS: { id: Tab; hash: string; label: string }[] = [
  { id: "brace", hash: "braces", label: "Braces" },
  { id: "hat_trick", hash: "hat-tricks", label: "Hat-tricks" },
  { id: "four_plus", hash: "four-or-more", label: "Four or more" },
  { id: "all", hash: "all", label: "All" },
];

const TYPE_MARK: Record<string, string> = {
  penalty: "P",
  free_kick: "FK",
  header: "H",
  left: "L",
  right: "R",
  other: "·",
  not_reported: "—",
};

const TYPE_TITLE: Record<string, string> = {
  penalty: "Penalty",
  free_kick: "Direct free kick",
  header: "Header",
  left: "Left foot",
  right: "Right foot",
  other: "Other",
  not_reported: "Type not recorded",
};

const ROWS = games as Game[];

export function MultiGoalGames() {
  const [tab, setTab] = useState<Tab>("all");
  const [player, setPlayer] = useState<PlayerId>("ronaldo");
  const [scope, setScope] = useState<Scope>("top_level");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const apply = () => {
      const hash = window.location.hash.replace("#", "");
      const found = TABS.find((item) => item.hash === hash);
      if (found) setTab(found.id);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  function choose(next: Tab) {
    setTab(next);
    const hash = TABS.find((item) => item.id === next)?.hash || "all";
    window.history.replaceState(window.history.state, "", `#${hash}`);
  }

  const inScope = useMemo(
    () => ROWS.filter((row) => scope === "all" || row.scope === "top_level"),
    [scope],
  );

  function count(who: PlayerId, which: Tab) {
    return inScope.filter((row) => row.player === who && (which === "all" || row.kind === which)).length;
  }

  const listed = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return inScope.filter((row) => {
      if (row.player !== player) return false;
      if (tab !== "all" && row.kind !== tab) return false;
      if (!needle) return true;
      return `${row.opponent} ${row.team} ${row.competition} ${row.season || ""}`.toLowerCase().includes(needle);
    });
  }, [inScope, player, tab, query]);

  const tallyGames = inScope.filter((row) => tab === "all" || row.kind === tab);
  const pageCount = Math.max(1, Math.ceil(listed.length / LEDGER_PAGE_SIZE));
  const paging = useLedgerPage(`${player}|${scope}|${tab}|${query}`, pageCount, true);
  const slice = listed.slice(paging.start, paging.start + LEDGER_PAGE_SIZE);

  return (
    <div className="frame page">
      <p className="kicker">Multi-goal games</p>
      <div className="section-head">
        <h2>Two, three, and more.</h2>
        <div className="section-tools">
          <ShareControl cardId="hat-tricks" pathname="/multi-goal-games" />
          <div className="medal-pair">
            <Portrait player="ronaldo" size={96} />
            <Portrait player="messi" size={96} />
          </div>
        </div>
      </div>
      <VideoCoverage />
      <MultiBoard />
      <details className="how-counted"><summary>How this is counted</summary>
      <p className="lede">A brace is exactly two goals in a match. A hat-trick is exactly three. Four or more stands apart. Both players use the same cut.</p>
      </details>

      <div className="toggles" style={{ margin: "18px 0" }}>
        <button type="button" aria-pressed={scope === "top_level"} onClick={() => setScope("top_level")}>Top-level</button>
        <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>All recorded</button>
      </div>

      <div className="multi-summary">
        {(["ronaldo", "messi"] as PlayerId[]).map((who) => (
          <section key={who} className={who}>
            <div className={who === "ronaldo" ? "name-ronaldo label" : "name-messi label"}>{PLAYER_META[who].name}</div>
            <div className="multi-counts">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="stat"
                  aria-pressed={player === who && tab === item.id}
                  onClick={() => { setPlayer(who); choose(item.id); }}
                >
                  <span className="label">{item.label}</span>
                  {" "}
                  <b className="stat-value">{count(who, item.id)}</b>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="filters">
        <button type="button" className="chip" aria-pressed={player === "ronaldo"} onClick={() => setPlayer("ronaldo")}>Ronaldo</button>
        <button type="button" className="chip" aria-pressed={player === "messi"} onClick={() => setPlayer("messi")}>Messi</button>
        <input className="search" placeholder="Search opponent, club, competition" aria-label="Search matches" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div data-ledger-root="">
        <LedgerPager noun="Matches" page={paging.page} pageCount={pageCount} total={listed.length} onPage={paging.go} pagerRef={paging.pagerRef} />
        <PageRail rows={listed} page={paging.page} pageCount={pageCount} onPage={paging.go} />
        <LedgerStage page={paging.page} rows={slice} rowKey={(row) => `${row.player}-${row.match_id}`}>
          {({ rows }) => (
            <div className="table-wrap has-stack">
              <table className="ledger-table loose">
                <thead>
                  <tr>
                    <th>Date</th><th>Team</th><th>Opponent</th><th>Competition</th><th>Season</th><th>Score</th><th>Goals</th><th>Watch</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={`${row.player}-${row.match_id}`}>
                      <td>{prettyDate(row.date)}</td>
                      <td><TeamChip name={row.team} tone={player} /></td>
                      <td><TeamChip name={row.opponent} /></td>
                      <td>{row.competition}</td>
                      <td>{row.season || "—"}</td>
                      <td>{score(row.final_score)}</td>
                      <td><Strikes strikes={row.strikes} /></td>
                      <td><WatchMark watch={row.watch} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ol className="ledger-stack">
                {rows.map((row) => (
                  <li key={`${row.player}-${row.match_id}`}>
                    <div className="stack-top">
                      <span className="stack-no">{prettyDate(row.date)} · {score(row.final_score)}</span>
                      <WatchMark watch={row.watch} />
                    </div>
                    <div className="stack-mid"><span>{teamShort(row.team)} · {row.season || "—"}</span><span>{row.competition}</span></div>
                    <div className="stack-bot"><TeamChip name={row.opponent} /></div>
                    <div className="stack-bot"><Strikes strikes={row.strikes} /></div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </LedgerStage>
        <LedgerPager noun="Matches" page={paging.page} pageCount={pageCount} total={listed.length} onPage={paging.go} compact />
      </div>
      <p className="stat-note">{listed.length} {PLAYER_META[player].name} {noun(listed.length, "match")} in this band. Watch opens the matched video. Partial coverage leaves the rest unverified.</p>

      <BunchBoard games={tallyGames} />
    </div>
  );
}

function Strikes({ strikes }: { strikes: Strike[] }) {
  return (
    <span className="strikes">
      {strikes.map((strike, index) => (
        <span key={`${strike.minute}-${index}`} className="strike">
          {strike.minute} <abbr className="type-mark" title={TYPE_TITLE[strike.type_simple] || "Type"}>{TYPE_MARK[strike.type_simple] || "·"}</abbr>
          {" "}
          <AssistBit strike={strike} />
          {index < strikes.length - 1 ? <span className="strike-gap"> · </span> : null}
        </span>
      ))}
    </span>
  );
}

function AssistBit({ strike }: { strike: Strike }) {
  if (strike.assist_status === "named" && strike.assisted_by) return <span>{strike.assisted_by}</span>;
  if (strike.assist_status === "penalty") return <span title="Penalty. No assist is awarded.">Penalty</span>;
  if (strike.assist_status === "free_kick") return <span title="Direct free kick. No assist is awarded.">Direct FK</span>;
  if (strike.assist_status === "solo") return <span title="Solo run. No assist is recorded.">Solo</span>;
  return <span title="not recorded by source" aria-label="not recorded by source">—</span>;
}

function BunchBoard({ games: rows }: { games: Game[] }) {
  const seasons = useMemo(() => [...new Set(rows.map((row) => row.season || row.date.slice(0, 4)))].sort(), [rows]);
  const [season, setSeason] = useState("all");
  const filtered = season === "all" ? rows : rows.filter((row) => (row.season || row.date.slice(0, 4)) === season);
  return (
    <section className="bunches">
      <div className="section-head">
        <h2>Where they come in bunches</h2>
        <label className="chip">
          Season
          <select aria-label="Season" value={season} onChange={(event) => setSeason(event.target.value)}>
            <option value="all">All seasons</option>
            {seasons.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <p className="stat-note">Each pip is a goal in that match. Two pips are a brace, three a hat-trick, and four or more a haul.</p>
      <div className="bunch-board">
        <BunchColumn player="ronaldo" rows={filtered.filter((row) => row.player === "ronaldo")} />
        <BunchColumn player="messi" rows={filtered.filter((row) => row.player === "messi")} />
      </div>
    </section>
  );
}

function BunchColumn({ player, rows }: { player: PlayerId; rows: Game[] }) {
  const ordered = useMemo(() => [...rows].sort((a, b) => a.date.localeCompare(b.date)), [rows]);
  const pageCount = Math.max(1, Math.ceil(ordered.length / LEDGER_PAGE_SIZE));
  const paging = useLedgerPage(`${player}|${ordered.length}|${ordered[0]?.date || ""}`, pageCount, true, player === "ronaldo" ? "ron" : "mes");
  const slice = ordered.slice(paging.start, paging.start + LEDGER_PAGE_SIZE);
  return (
    <section className={`bunch-col ${player}`} data-ledger-root="">
      <h3 className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{PLAYER_META[player].name}</h3>
      {pageCount > 1 ? <LedgerPager noun="Matches" page={paging.page} pageCount={pageCount} total={ordered.length} onPage={paging.go} pagerRef={paging.pagerRef} /> : null}
      {pageCount > 1 ? <PageRail rows={ordered} page={paging.page} pageCount={pageCount} onPage={paging.go} /> : null}
      <LedgerStage page={paging.page} rows={slice} rowKey={(row) => row.match_id}>
        {({ rows: shown }) => (
          <div className="bunch-grid">
            {shown.map((game) => <BunchTile key={game.match_id} game={game} />)}
          </div>
        )}
      </LedgerStage>
    </section>
  );
}

function BunchTile({ game }: { game: Game }) {
  const haul = game.goals >= 4;
  return (
    <article className={`bunch-tile ${game.player} ${haul ? "haul" : game.kind}`}>
      <header>
        <time dateTime={game.date}>{prettyDate(game.date)}</time>
        <TeamChip name={game.opponent} tone={game.player} />
      </header>
      <span className="pips" aria-label={pluralise(game.goals, "goal")}>
        {Array.from({ length: Math.min(game.goals, 6) }, (_, index) => <i key={index} />)}
        {game.goals > 6 ? <b>+{game.goals - 6}</b> : null}
      </span>
      <p>{game.competition}{game.season ? ` · ${game.season}` : ""}</p>
    </article>
  );
}
