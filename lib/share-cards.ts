import { int, longDate, num, pluralise } from "./format.ts";

export type PlayerId = "ronaldo" | "messi";

export type ShareCard = {
  id: string;
  title: string;
  label: string;
  ronaldo: string;
  messi: string;
  ronaldoDetail: string | null;
  messiDetail: string | null;
  source: string;
  note: string | null;
  pages: string[];
  image: string;
  alt: string;
  tweet: string;
};

type HonourItem = { competition: string; detail: string | null };
type HonourGroup = { kind: string; team: string; items: HonourItem[] };

export type ShareSources = {
  summary: {
    retrieved_on: string;
    players: Record<PlayerId, {
      goals_top_level: number;
      assists_top_level: number;
      appearances_top_level: number;
      goals_per_game_top_level: number;
    }>;
    big_games: Record<PlayerId, { ucl: { goals: number } }>;
    charts: Record<PlayerId, { by_calendar_year: { key: string; value: number }[] }>;
    multi_goal: Record<PlayerId, { top_level: { hat_trick: number } }>;
  };
  honours: { players: Record<PlayerId, { groups: HonourGroup[] }> };
  individual: { events: { player: string; family: string }[] };
  headToHead: {
    summary: Record<PlayerId, { wins: number; draws: number; losses: number; goals: number; assists: number }>;
  };
  road: { milestone: number; players: Record<PlayerId, { remaining: number }> };
  viewStats: { players: Record<PlayerId, { non_penalty: number }> };
};

const YOUTH_SIDE = /\bU-?\d+\b|Olympic|youth/i;

/** Senior winning seasons on the Wikipedia honours lists. Youth sides are left out. */
export function seniorTrophies(groups: HonourGroup[]): number {
  let count = 0;
  for (const group of groups) {
    if (group.kind !== "team" || YOUTH_SIDE.test(group.team)) continue;
    for (const item of group.items) {
      if (!item.detail) {
        count += 1;
        continue;
      }
      count += item.detail.split(",").map((part) => part.trim()).filter(Boolean).length;
    }
  }
  return count;
}

export function ballonCount(events: { player: string; family: string }[], player: PlayerId): number {
  return events.filter((event) => event.player === player && event.family === "ballon").length;
}

function yearValue(rows: { key: string; value: number }[], year: string): number | null {
  const found = rows.find((row) => row.key === year);
  return found ? found.value : null;
}

function card(input: Omit<ShareCard, "image" | "alt" | "tweet"> & { snapshot: string }): ShareCard {
  const { snapshot, ...rest } = input;
  const alt = `${rest.title}. Ronaldo ${rest.ronaldo}, Messi ${rest.messi}. The GOAT Ledger.`;
  const tweet = `${rest.title}. Ronaldo ${rest.ronaldo}, Messi ${rest.messi}. The GOAT Ledger.`;
  return {
    ...rest,
    source: `${rest.source} Data ${longDate(snapshot)}.`,
    image: `/og/${rest.id}.png`,
    alt,
    tweet,
  };
}

export function buildShareCards(sources: ShareSources): ShareCard[] {
  const snapshot = sources.summary.retrieved_on;
  const players = sources.summary.players;
  const trophies = {
    ronaldo: seniorTrophies(sources.honours.players.ronaldo.groups),
    messi: seniorTrophies(sources.honours.players.messi.groups),
  };
  const ballons = {
    ronaldo: ballonCount(sources.individual.events, "ronaldo"),
    messi: ballonCount(sources.individual.events, "messi"),
  };
  const hats = sources.summary.multi_goal;
  const h2h = sources.headToHead.summary;
  const year = snapshot.slice(0, 4);
  const goalsThisYear = {
    ronaldo: yearValue(sources.summary.charts.ronaldo.by_calendar_year, year),
    messi: yearValue(sources.summary.charts.messi.by_calendar_year, year),
  };
  if (goalsThisYear.ronaldo == null || goalsThisYear.messi == null) {
    throw new Error(`No calendar-year goals for ${year}`);
  }

  const record = (player: PlayerId) =>
    `${h2h[player].wins}–${h2h[player].draws}–${h2h[player].losses}`;
  const involvement = (player: PlayerId) =>
    `${pluralise(h2h[player].goals, "goal")} · ${pluralise(h2h[player].assists, "assist")}`;

  return [
    card({
      snapshot,
      id: "goals",
      title: "Top-level career goals",
      label: "Goals",
      ronaldo: int(players.ronaldo.goals_top_level),
      messi: int(players.messi.goals_top_level),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Top-level senior matches.",
      note: "Includes the 12 Dec goal.",
      pages: ["/", "/goals/ronaldo", "/goals/messi"],
    }),
    card({
      snapshot,
      id: "assists",
      title: "Top-level assists",
      label: "Assists",
      ronaldo: int(players.ronaldo.assists_top_level),
      messi: int(players.messi.assists_top_level),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Transfermarkt match feed.",
      note: null,
      pages: ["/assists/ronaldo", "/assists/messi"],
    }),
    card({
      snapshot,
      id: "appearances",
      title: "Top-level appearances",
      label: "Appearances",
      ronaldo: int(players.ronaldo.appearances_top_level),
      messi: int(players.messi.appearances_top_level),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Top-level matches played.",
      note: null,
      pages: ["/records"],
    }),
    card({
      snapshot,
      id: "trophies",
      title: "Senior team trophies",
      label: "Trophies",
      ronaldo: int(trophies.ronaldo),
      messi: int(trophies.messi),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Senior winning seasons.",
      note: "Youth golds are not included.",
      pages: ["/trophies"],
    }),
    card({
      snapshot,
      id: "ballons",
      title: "Ballons d’Or",
      label: "Ballons d’Or",
      ronaldo: int(ballons.ronaldo),
      messi: int(ballons.messi),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Wikipedia Ballon d’Or lines.",
      note: "Dream Team selections are not included.",
      pages: ["/honours"],
    }),
    card({
      snapshot,
      id: "hat-tricks",
      title: "Hat-tricks",
      label: "Hat-tricks",
      ronaldo: int(hats.ronaldo.top_level.hat_trick),
      messi: int(hats.messi.top_level.hat_trick),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Exactly three in a match.",
      note: null,
      pages: ["/multi-goal-games", "/hat-tricks"],
    }),
    card({
      snapshot,
      id: "head-to-head",
      title: "Head to head",
      label: "Wins, draws, losses",
      ronaldo: record("ronaldo"),
      messi: record("messi"),
      ronaldoDetail: involvement("ronaldo"),
      messiDetail: involvement("messi"),
      source: "Senior matches both played.",
      note: null,
      pages: ["/head-to-head"],
    }),
    card({
      snapshot,
      id: "big-games",
      title: "Champions League goals",
      label: "Goals",
      ronaldo: int(sources.summary.big_games.ronaldo.ucl.goals),
      messi: int(sources.summary.big_games.messi.ucl.goals),
      ronaldoDetail: null,
      messiDetail: null,
      source: "UEFA Champions League, top-level log.",
      note: null,
      pages: ["/big-games"],
    }),
    card({
      snapshot,
      id: "road",
      title: "Road to 1,000",
      label: "To 1,000",
      ronaldo: int(sources.road.players.ronaldo.remaining),
      messi: int(sources.road.players.messi.remaining),
      ronaldoDetail: `${int(sources.road.players.ronaldo.remaining)} to ${int(sources.road.milestone)}`,
      messiDetail: `${int(sources.road.players.messi.remaining)} to ${int(sources.road.milestone)}`,
      source: "Top-level goals still needed.",
      note: null,
      pages: ["/road-to-1000"],
    }),
    card({
      snapshot,
      id: "race",
      title: "The race",
      label: "Cumulative goals",
      ronaldo: int(players.ronaldo.goals_top_level),
      messi: int(players.messi.goals_top_level),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Cumulative top-level goals.",
      note: null,
      pages: ["/race"],
    }),
    card({
      snapshot,
      id: "anatomy",
      title: "Non-penalty goals",
      label: "Non-penalty",
      ronaldo: int(sources.viewStats.players.ronaldo.non_penalty),
      messi: int(sources.viewStats.players.messi.non_penalty),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Goals that are not penalties.",
      note: null,
      pages: ["/anatomy"],
    }),
    card({
      snapshot,
      id: "charts",
      title: `Goals in ${year}`,
      label: year,
      ronaldo: int(goalsThisYear.ronaldo),
      messi: int(goalsThisYear.messi),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Calendar year, from the top-level goal log.",
      note: `${year} is a partial year.`,
      pages: ["/charts"],
    }),
    card({
      snapshot,
      id: "compare",
      title: "Goals per match",
      label: "Per match",
      ronaldo: num(players.ronaldo.goals_per_game_top_level, 3),
      messi: num(players.messi.goals_per_game_top_level, 3),
      ronaldoDetail: null,
      messiDetail: null,
      source: "Goals divided by appearances.",
      note: null,
      pages: ["/compare"],
    }),
  ];
}

export function tweetIntent(text: string, pageUrl: string): string {
  const url = new URL("https://twitter.com/intent/tweet");
  url.searchParams.set("text", text);
  url.searchParams.set("url", pageUrl);
  return url.toString();
}
