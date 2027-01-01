import { readFileSync } from "node:fs";
import { join } from "node:path";
import { honours, PLAYER_META, PLAYER_ORDER, summary, type PlayerId } from "@/lib/data";
import type { Cell, Legend, StatKey } from "@/lib/legends";
import { PROFILES } from "@/lib/profiles";

// Messi and Ronaldo in the Legends comparison, built from this ledger's own
// logs and honours list so the figures move with every data refresh. Server
// only: it reads the full goal logs from disk.

type Goal = { season: string; date: string; team: string; scope: string; competition: string };
type HonourItem = { competition: string; detail: string | null };

const CONTINENTAL = /Champions League|Europa League|UEFA Cup|CONCACAF Champions|AFC Champions/;
const LEAGUES = ["La Liga", "Ligue 1", "Premier League", "Serie A", "Saudi Pro League", "MLS Cup"];
const TOP_SCORER = ["Pichichi Trophy", "Premier League Golden Boot", "Capocannoniere", "Saudi Pro League Golden Boot", "MLS Golden Boot"];
// Both played the 2006, 2010, 2014, 2018, 2022 and 2026 finals.
const WORLD_CUPS_PLAYED: Record<PlayerId, number> = { messi: 6, ronaldo: 6 };

function readGoals(player: PlayerId): Goal[] {
  return JSON.parse(readFileSync(join(process.cwd(), "data/generated", `goals-${player}.json`), "utf8"));
}

function honourItems(player: PlayerId): HonourItem[] {
  const groups = (honours.players as Record<string, { groups: { items: HonourItem[] }[] }>)[player].groups;
  return groups.flatMap((group) => group.items);
}

// Count the years listed against a competition, e.g. "2009, 2010, 2011" is 3.
function countYears(items: HonourItem[], names: string[], filter?: (year: string) => boolean) {
  return items
    .filter((item) => names.includes(item.competition) && item.detail)
    .flatMap((item) => (item.detail as string).split(",").map((year) => year.trim()).filter(Boolean))
    .filter((year) => (filter ? filter(year) : true)).length;
}

const v = (value: number, note?: string): Cell => ({ value, status: "verified", ...(note ? { note } : {}) });

function ledgerLegend(player: PlayerId): Legend {
  const meta = PLAYER_META[player];
  const profile = PROFILES[player];
  const row = summary.players[player];
  const goals = readGoals(player).filter((goal) => goal.scope === "top_level");
  const clubGoals = goals.filter((goal) => goal.team !== meta.country);
  const intlGoals = goals.length - clubGoals.length;
  const intl = (summary.international as Record<string, { appearances: number }[]>)[player];
  const caps = intl.reduce((sum, competition) => sum + competition.appearances, 0);
  const wc = summary.big_games[player].world_cup;
  const items = honourItems(player);

  const bySeason = new Map<string, number>();
  for (const goal of clubGoals) {
    // MLS plays one campaign a calendar year, so a July to June season would cut it in half.
    const season = goal.team.startsWith("Inter Miami") ? goal.date.slice(0, 4) : goal.season;
    bySeason.set(season, (bySeason.get(season) ?? 0) + 1);
  }
  const seasons = [...bySeason.entries()].sort(([a], [b]) => a.localeCompare(b));
  const best = seasons.reduce((top, entry) => (entry[1] > top[1] ? entry : top), seasons[0]);
  let three = { goals: 0, from: "", to: "" };
  for (let index = 0; index + 2 < seasons.length; index += 1) {
    const total = seasons[index][1] + seasons[index + 1][1] + seasons[index + 2][1];
    if (total > three.goals) three = { goals: total, from: seasons[index][0], to: seasons[index + 2][0] };
  }
  const firstYear = profile.clubs[0].from;
  const lastYear = Number(summary.retrieved_on.slice(0, 4));

  const ballon = player === "messi"
    ? countYears(items, ["Ballon d'Or"])
    : countYears(items, ["Ballon d'Or/FIFA Ballon d'Or"]);
  // FIFA's own award ran as the FIFA Ballon d'Or from 2010 to 2015.
  const worldPlayer = player === "messi"
    ? countYears(items, ["FIFA World Player of the Year/FIFA Ballon d'Or/The Best FIFA Men's Player"])
    : countYears(items, ["FIFA World Player of the Year", "The Best FIFA Men's Player"])
      + countYears(items, ["Ballon d'Or/FIFA Ballon d'Or"], (year) => Number(year) >= 2010 && Number(year) <= 2015);

  const stats: Record<StatKey, Cell> = {
    official_apps: v(row.appearances_top_level),
    official_goals: v(row.goals_top_level),
    club_goals: v(clubGoals.length),
    intl_caps: v(caps),
    intl_goals: v(intlGoals),
    assists: v(row.assists_top_level),
    penalty_goals: v(row.goals_penalty),
    wc_tournaments: v(WORLD_CUPS_PLAYED[player]),
    wc_apps: v(wc.appearances ?? 0),
    wc_goals: v(wc.goals),
    wc_assists: v(wc.assists),
    wc_titles: v(countYears(items, ["FIFA World Cup"])),
    wc_best_player: v(countYears(items, ["FIFA World Cup Golden Ball"])),
    continental_goals: v(goals.filter((goal) => CONTINENTAL.test(goal.competition)).length),
    continental_final_goals: v(row.goals_ucl_final),
    league_titles: v(countYears(items, LEAGUES), player === "messi" ? "Includes the 2025 MLS Cup" : undefined),
    continental_titles: v(countYears(items, ["UEFA Champions League"])),
    intl_titles: v(countYears(items, ["FIFA World Cup", "Copa América", "UEFA European Championship"])),
    ballon_dor: v(ballon),
    world_player: v(worldPlayer),
    top_scorer_titles: v(countYears(items, TOP_SCORER)),
    best_season: { value: best[1], status: "verified", label: best[0].replace("/", "–") },
    best_three_seasons: { value: three.goals, status: "verified", label: `${three.from.replace("/", "–")} to ${three.to.replace("/", "–")}` },
    seasons_30: v(seasons.filter(([, count]) => count >= 30).length),
    seasons_20: v(seasons.filter(([, count]) => count >= 20).length),
    career_span: v(lastYear - firstYear + 1, "Still playing"),
  };

  return {
    id: player,
    name: meta.name,
    short: meta.short,
    country: meta.country,
    era: `${firstYear}–`,
    fullName: profile.fullName,
    born: profile.born,
    birthplace: profile.birthplace,
    position: "Forward",
    clubs: [],
    nations: [],
    stats,
    notes: ["Figures from this ledger's match logs. Senior friendlies for the national team count; club friendlies do not."],
    sources: [{ id: "ledger", label: "This ledger", url: `/goals/${player}/` }],
  };
}

export function ledgerLegends(): Legend[] {
  return PLAYER_ORDER.map(ledgerLegend);
}
