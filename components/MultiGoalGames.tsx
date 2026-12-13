"use client";

import { useEffect, useMemo, useState } from "react";
import games from "@/data/generated/multi-goal-games.json";
import { MultiBoard } from "@/components/Dashboards";
import { Portrait } from "@/components/Portrait";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { prettyDate, score, teamShort } from "@/lib/format";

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
  watch: { url: string; label: string };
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
    window.history.replaceState(null, "", `#${hash}`);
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

  return (
    <div className="frame page">
      <p className="kicker">Multi-goal games</p>
      <div className="section-head">
        <h2>Two, three, and more.</h2>
        <div className="medal-pair">
          <Portrait player="ronaldo" size={96} />
          <Portrait player="messi" size={96} />
        </div>
      </div>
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
          <section key={who}>
            <div className={who === "ronaldo" ? "name-ronaldo label" : "name-messi label"}>{PLAYER_META[who].name}</div>
            <div className="multi-counts">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={player === who && tab === item.id}
                  onClick={() => { setPlayer(who); choose(item.id); }}
                >
                  <span className="label">{item.label}</span>
                  <b>{count(who, item.id)}</b>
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
      <p className="stat-note">{listed.length} {PLAYER_META[player].name} matches in this band. Watch opens a YouTube search, not a verified clip.</p>

      <div className="table-wrap has-stack">
        <table className="ledger-table loose">
          <thead>
            <tr>
              <th>Date</th><th>Team</th><th>Opponent</th><th>Competition</th><th>Season</th><th>Score</th><th>Goals</th><th>Watch</th>
            </tr>
          </thead>
          <tbody>
            {listed.map((row) => (
              <tr key={`${row.player}-${row.match_id}`}>
                <td>{prettyDate(row.date)}</td>
                <td>{teamShort(row.team)}</td>
                <td>{teamShort(row.opponent)}</td>
                <td>{row.competition}</td>
                <td>{row.season || "—"}</td>
                <td>{score(row.final_score)}</td>
                <td><Strikes strikes={row.strikes} /></td>
                <td><a className="watch" href={row.watch.url} target="_blank" rel="noreferrer" title={row.watch.label}>Search</a></td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="ledger-stack">
          {listed.map((row) => (
            <li key={`${row.player}-${row.match_id}`}>
              <div className="stack-top">
                <span className="stack-no">{prettyDate(row.date)} · {score(row.final_score)}</span>
                <a className="watch" href={row.watch.url} target="_blank" rel="noreferrer" title={row.watch.label}>Search</a>
              </div>
              <div className="stack-mid"><span>{teamShort(row.team)} · {row.season || "—"}</span><span>{row.competition}</span></div>
              <div className="stack-bot"><span>{teamShort(row.opponent)}</span></div>
              <div className="stack-bot"><Strikes strikes={row.strikes} /></div>
            </li>
          ))}
        </ol>
      </div>

      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 48 }}>Where they come in bunches</h2>
      <div className="columns">
        {(["ronaldo", "messi"] as PlayerId[]).map((who) => {
          const rows = tallyGames.filter((row) => row.player === who);
          return (
            <section key={who}>
              <h3 className={who === "ronaldo" ? "name-ronaldo" : "name-messi"}>{PLAYER_META[who].name}</h3>
              <Tally title="By opponent" rows={top(rows, (row) => row.opponent)} />
              <Tally title="By competition" rows={top(rows, (row) => row.competition)} />
              <Tally title="By club" rows={top(rows, (row) => row.team)} />
              <Tally title="By season" rows={top(rows, (row) => row.season || "—")} />
              <Tally title="By age" rows={top(rows, (row) => row.age_years == null ? "—" : String(Math.floor(row.age_years)))} />
            </section>
          );
        })}
      </div>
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

function top(rows: Game[], key: (row: Game) => string) {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([name, count]) => ({ name, count }));
}

function Tally({ title, rows }: { title: string; rows: { name: string; count: number }[] }) {
  return (
    <div className="tally">
      <h4 className="label">{title}</h4>
      <table className="ledger-table loose">
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}><td>{teamShort(row.name)}</td><td>{row.count}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
