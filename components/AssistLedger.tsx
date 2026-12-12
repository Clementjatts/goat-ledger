"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { prettyDate, teamShort } from "@/lib/format";
import { path, RETRIEVED_ON } from "@/lib/site";
import { CountUp } from "@/components/CountUp";

type Assist = {
  id: string;
  number: number;
  date: string;
  team: string;
  opponent: string;
  competition: string;
  round: string | null;
  scope: string;
  assists_in_match: number;
  assist_index: number;
  scorer_status: string;
  watch: { url: string };
};

export function AssistLedger({ player }: { player: PlayerId }) {
  const [rows, setRows] = useState<Assist[] | null>(null);
  const [error, setError] = useState("");
  const [scope, setScope] = useState("top_level");
  const [competition, setCompetition] = useState("all");
  const [query, setQuery] = useState("");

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

  const filtered = useMemo(() => {
    if (!rows) return [];
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (scope === "top_level" && row.scope !== "top_level") return false;
      if (competition !== "all" && row.competition !== competition) return false;
      if (!needle) return true;
      return `${row.opponent} ${row.competition} ${row.team}`.toLowerCase().includes(needle);
    });
  }, [rows, scope, competition, query]);

  const competitions = useMemo(() => [...new Set(rows?.map((row) => row.competition) ?? [])].sort(), [rows]);
  if (error) return <p className="loading">{error}</p>;
  if (!rows) return <p className="loading">Opening the ledger…</p>;

  return (
    <div className="frame page">
      <p className="kicker">Assists · {PLAYER_META[player].name}</p>
      <div className="ledger-top">
        <div>
          <h1 className="ledger-title">Every assist, counted.</h1>
          <p className="lede">Transfermarkt’s match feed records the count. It does not name the scorer. Data accurate to {RETRIEVED_ON}.</p>
          <p className="toggles" style={{ marginTop: 14 }}>
            <Link href={path("/assists/ronaldo")} aria-current={player === "ronaldo" ? "page" : undefined}>Ronaldo</Link>
            <Link href={path("/assists/messi")} aria-current={player === "messi" ? "page" : undefined}>Messi</Link>
            <button type="button" aria-pressed={scope === "top_level"} onClick={() => setScope("top_level")}>Top-level</button>
            <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>All recorded</button>
          </p>
        </div>
        <div className="ledger-count">
          <b><CountUp value={filtered.length} /></b>
          <div className="label">Assists logged</div>
        </div>
      </div>
      <div className="filters">
        <select className="chip" aria-label="Competition" value={competition} onChange={(event) => setCompetition(event.target.value)}>
          <option value="all">Competition</option>
          {competitions.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <input className="search" placeholder="Search opponent" aria-label="Search opponent" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className="table-wrap">
        <table className="ledger-table">
          <thead>
            <tr>
              <th>No.</th><th>Date</th><th>Team</th><th>Competition</th><th>Opponent</th><th>Round</th><th>In match</th><th>Scorer</th><th>Watch</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td>{row.number}</td>
                <td>{prettyDate(row.date)}</td>
                <td>{teamShort(row.team)}</td>
                <td>{row.competition}</td>
                <td>{teamShort(row.opponent)}</td>
                <td>{row.round || "—"}</td>
                <td>{row.assist_index}/{row.assists_in_match}</td>
                <td>Not named by source</td>
                <td><a className="watch" href={row.watch.url} target="_blank" rel="noreferrer">Watch ▸</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
