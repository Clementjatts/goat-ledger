"use client";

import { useEffect, useMemo, useState } from "react";
import compareIndex from "@/data/generated/compare-index.json";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { int, num } from "@/lib/format";
import { useStatView } from "@/components/StatView";
import { rateLabel } from "@/lib/stats";

type Row = {
  date: string;
  season: string | null;
  age: number;
  category: string;
  country: boolean;
  venue: "H" | "A" | null;
  competition: string | null;
  goals: number;
  non_penalty: number;
  assists: number;
  minutes: number | null;
};

const CUTS = [
  ["all", "All competitions"],
  ["domestic_league", "League"],
  ["domestic_cup", "Domestic cup"],
  ["continental", "Continental"],
  ["international_tournament", "International tournament"],
  ["international_friendly", "International friendly"],
] as const;

type Filters = {
  cut: string;
  side: string;
  season: string;
  place: string;
  ageFrom: string;
  ageTo: string;
  metric: string;
};

const EMPTY: Filters = { cut: "all", side: "all", season: "all", place: "all", ageFrom: "", ageTo: "", metric: "goals" };

function readFilters(): Filters {
  if (typeof window === "undefined") return EMPTY;
  const params = new URLSearchParams(window.location.search);
  const age = params.get("age") || "";
  const [ageFrom = "", ageTo = ""] = age.split("-");
  return {
    cut: params.get("cut") || "all",
    side: params.get("side") || "all",
    season: params.get("season") || "all",
    place: params.get("place") || "all",
    ageFrom,
    ageTo,
    metric: params.get("metric") || "goals",
  };
}

function writeFilters(filters: Filters) {
  const url = new URL(window.location.href);
  const put = (key: string, value: string, skip: string) => {
    if (value && value !== skip) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  };
  put("cut", filters.cut, "all");
  put("side", filters.side, "all");
  put("season", filters.season, "all");
  put("place", filters.place, "all");
  put("metric", filters.metric, "goals");
  if (filters.ageFrom || filters.ageTo) url.searchParams.set("age", `${filters.ageFrom}-${filters.ageTo}`);
  else url.searchParams.delete("age");
  const next = `${url.pathname}${url.search}${url.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next !== current) window.history.replaceState(null, "", next);
}

export function CompareBuilder() {
  const { basis, rate } = useStatView();
  const [filters, setFilters] = useState<Filters>(EMPTY);
  useEffect(() => {
    setFilters(readFilters());
  }, []);

  const seasons = useMemo(() => {
    const values = new Set<string>();
    for (const player of ["ronaldo", "messi"] as PlayerId[]) {
      for (const season of compareIndex.seasons[player]) values.add(season);
    }
    return [...values];
  }, []);

  function update(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    setFilters(next);
    writeFilters(next);
  }

  return (
    <>
      <p className="lede">{compareIndex.definition}</p>
      <form className="compare-filters" onSubmit={(event) => event.preventDefault()}>
        <label>Metric
          <select value={filters.metric} onChange={(event) => update({ metric: event.target.value })}>
            <option value="goals">Goals</option>
            <option value="assists">Assists</option>
            <option value="both">Goals and assists</option>
          </select>
        </label>
        <label>Competition
          <select value={filters.cut} onChange={(event) => update({ cut: event.target.value })}>
            {CUTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label>Club or country
          <select value={filters.side} onChange={(event) => update({ side: event.target.value })}>
            <option value="all">Both</option>
            <option value="club">Club</option>
            <option value="country">Country</option>
          </select>
        </label>
        <label>Season
          <select value={filters.season} onChange={(event) => update({ season: event.target.value })}>
            <option value="all">All seasons</option>
            {seasons.map((season) => <option key={season} value={season}>{season}</option>)}
          </select>
        </label>
        <label>Age from
          <input inputMode="numeric" value={filters.ageFrom} placeholder="Any" aria-label="Age from" onChange={(event) => update({ ageFrom: event.target.value.replace(/\D/g, "").slice(0, 2) })} />
        </label>
        <label>Age to
          <input inputMode="numeric" value={filters.ageTo} placeholder="Any" aria-label="Age to" onChange={(event) => update({ ageTo: event.target.value.replace(/\D/g, "").slice(0, 2) })} />
        </label>
        <label>Home or away
          <select value={filters.place} onChange={(event) => update({ place: event.target.value })}>
            <option value="all">Either</option>
            <option value="H">Home</option>
            <option value="A">Away</option>
          </select>
        </label>
      </form>
      <p className="stat-note">The address bar holds this cut, so the link can be shared. All goals or non-penalty, and totals or per 90, follow the switch in the header. {rateLabel(rate)}.</p>
      <div className="compare-result">
        {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
          <Result key={player} player={player} rows={compareIndex.players[player] as Row[]} filters={filters} basis={basis} rate={rate} />
        ))}
      </div>
    </>
  );
}

function Result({ player, rows, filters, basis, rate }: {
  player: PlayerId;
  rows: Row[];
  filters: Filters;
  basis: "all" | "np";
  rate: "total" | "per90" | "per-match";
}) {
  const chosen = rows.filter((row) => {
    if (filters.cut !== "all" && row.category !== filters.cut) return false;
    if (filters.side === "club" && row.country) return false;
    if (filters.side === "country" && !row.country) return false;
    if (filters.season !== "all" && row.season !== filters.season) return false;
    if (filters.ageFrom && row.age < Number(filters.ageFrom)) return false;
    if (filters.ageTo && row.age > Number(filters.ageTo)) return false;
    if (filters.place !== "all" && row.venue !== filters.place) return false;
    return true;
  });
  const goals = chosen.reduce((sum, row) => sum + (basis === "np" ? row.non_penalty : row.goals), 0);
  const assists = chosen.reduce((sum, row) => sum + row.assists, 0);
  const known = chosen.filter((row) => typeof row.minutes === "number");
  const minutes = known.reduce((sum, row) => sum + (row.minutes || 0), 0);
  const goalsKnown = known.reduce((sum, row) => sum + (basis === "np" ? row.non_penalty : row.goals), 0);
  const assistsKnown = known.reduce((sum, row) => sum + row.assists, 0);
  const venueKnown = chosen.filter((row) => row.venue === "H" || row.venue === "A").length;
  const metricGoals = filters.metric !== "assists";
  const metricAssists = filters.metric !== "goals";
  const figure = (count: number, countKnown: number) => {
    if (!chosen.length) return "—";
    if (rate === "per-match") return num(count / chosen.length);
    if (rate === "per90") return minutes ? num((countKnown * 90) / minutes) : "—";
    return int(count);
  };
  return (
    <article className={`compare-card compare-${player}`}>
      <p className="kicker">{PLAYER_META[player].name}</p>
      <div className="compare-figures">
        {metricGoals ? (
          <div>
            <b>{figure(goals, goalsKnown)}</b>
            <span>{basis === "np" ? "Non-penalty goals" : "Goals"} · {rateLabel(rate)}</span>
          </div>
        ) : null}
        {metricAssists ? (
          <div>
            <b>{figure(assists, assistsKnown)}</b>
            <span>Assists · {rateLabel(rate)}</span>
          </div>
        ) : null}
      </div>
      <p className="stat-note">
        {int(chosen.length)} matches. {int(goals)} {basis === "np" ? "non-penalty goals" : "goals"} and {int(assists)} assists in the cut.
        {" "}Minutes known for {int(known.length)} of {int(chosen.length)}.
        {filters.place === "all" ? ` Venue known for ${int(venueKnown)} of ${int(chosen.length)}.` : ""}
        {basis === "np" && metricAssists ? " Assists are not split by penalty." : ""}
      </p>
    </article>
  );
}
