import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderCard } from "../lib/card-svg.ts";
import { pluralise, signedPlural } from "../lib/format.ts";
import { loadShareCards, loadWeekSources } from "../lib/load-ledger.ts";
import { buildShareCards, seniorTrophies, tweetIntent } from "../lib/share-cards.ts";
import { buildThisWeek, milestonePhrase, OPPONENT_CONFLICT, OPPONENT_MISSING, weekWindow } from "../lib/this-week.ts";

const mashed = /[A-Za-z]\d|\d[A-Za-z]/;

test("pluralise keeps a space between the number and the word", () => {
  assert.equal(pluralise(1, "goal"), "1 goal");
  assert.equal(pluralise(2, "goal"), "2 goals");
  assert.equal(pluralise(0, "appearance"), "0 appearances");
  assert.equal(pluralise(1, "appearance"), "1 appearance");
  assert.equal(signedPlural(1, "goal"), "+1 goal");
  assert.equal(signedPlural(2, "assist"), "+2 assists");
  assert.equal(signedPlural(0, "goal"), "0 goals");
  assert.equal(mashed.test(pluralise(989, "goal")), false);
});

test("the week window follows the snapshot, not the clock", () => {
  assert.deepEqual(weekWindow("2026-12-13"), { start: "2026-12-07", end: "2026-12-13" });
  assert.equal(milestonePhrase(11, 1000), "11 to 1,000");
  assert.equal(milestonePhrase(63, 1000), "63 to 1,000");
});

test("this week reproduces the 14 December snapshot", () => {
  // Pinned to that day so the checks stay fixed while the data keeps refreshing.
  const week = buildThisWeek({ ...loadWeekSources(), snapshot: "2026-12-14" });
  assert.equal(week.snapshot, "2026-12-14");
  assert.equal(week.stamp, "Data as of 14 December 2026");
  assert.equal(week.windowStart, "2026-12-08");
  assert.deepEqual(Object.keys(week.players), ["ronaldo", "messi"]);

  const ronaldo = week.players.ronaldo;
  assert.equal(ronaldo.inLastSevenDays, true);
  assert.equal(ronaldo.fallback, null);
  assert.deepEqual(ronaldo.matches.map((match) => match.date), ["2026-12-08", "2026-12-12"]);
  assert.equal(ronaldo.matches[0].opponent, "Al-Gharafa SC");
  assert.equal(ronaldo.matches[0].goalsLabel, "0 goals");
  assert.equal(ronaldo.matches[0].assistsLabel, "1 assist");
  assert.equal(ronaldo.matches[1].opponent, "Al-Shabab FC");
  assert.equal(ronaldo.matches[1].dateLabel, "12 Dec 2026");
  assert.equal(ronaldo.matches[1].goalsLabel, "1 goal");
  assert.equal(ronaldo.matches[1].assistsLabel, "1 assist");
  assert.deepEqual(ronaldo.delta, { goals: 1, assists: 2, appearances: 2 });
  assert.equal(ronaldo.deltaLabels.goals, "+1 goal");
  assert.equal(ronaldo.deltaLabels.assists, "+2 assists");
  assert.equal(ronaldo.deltaLabels.appearances, "+2 appearances");

  const messi = week.players.messi;
  assert.equal(messi.inLastSevenDays, false);
  assert.equal(messi.fallback, "No match in the last 7 days.");
  assert.equal(messi.matches.length, 1);
  assert.equal(messi.matches[0].date, "2026-11-28");
  assert.equal(messi.matches[0].dateLabel, "28 Nov 2026");
  assert.equal(messi.matches[0].opponent, null);
  assert.equal(messi.matches[0].opponentNote, OPPONENT_MISSING);
  assert.equal(messi.matches[0].competition, "MLS Cup Playoffs");
  assert.equal(messi.matches[0].venue, "Away");
  assert.equal(messi.matches[0].goals, 0);
  assert.equal(messi.matches[0].assists, 0);
  assert.deepEqual(messi.delta, { goals: 0, assists: 0, appearances: 0 });
  assert.equal(messi.milestone, "63 to 1,000");
});

test("this week follows the latest refresh", () => {
  const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
  const road = JSON.parse(readFileSync("data/generated/road-to-1000.json", "utf8"));
  const week = buildThisWeek(loadWeekSources());
  assert.equal(week.snapshot, summary.retrieved_on);
  assert.deepEqual(weekWindow(week.snapshot), { start: week.windowStart, end: week.windowEnd });
  for (const player of ["ronaldo", "messi"] as const) {
    const block = week.players[player];
    assert.equal(block.milestone, milestonePhrase(road.players[player].remaining, 1000));
    for (const match of block.matches) {
      assert.equal(match.goalsLabel, pluralise(match.goals, "goal"));
      assert.equal(match.assistsLabel, pluralise(match.assists, "assist"));
      if (block.inLastSevenDays) assert.ok(match.date >= week.windowStart && match.date <= week.windowEnd, match.date);
    }
  }
});

test("a date with two opponents is marked, not guessed", () => {
  const week = buildThisWeek({
    snapshot: "2026-12-13",
    matches: {
      ronaldo: [{ date: "2026-12-12", competition: "League", venue: "H", goals: 1, assists: 0 }],
      messi: [],
    },
    goals: {
      ronaldo: [
        { date: "2026-12-12", opponent: "Alpha FC", scope: "top_level" },
        { date: "2026-12-12", opponent: "Beta FC", scope: "top_level" },
      ],
      messi: [],
    },
    assists: { ronaldo: [], messi: [] },
    milestones: {
      ronaldo: { remaining: 11, target: 1000 },
      messi: { remaining: 63, target: 1000 },
    },
  });
  assert.equal(week.players.ronaldo.matches[0].opponent, null);
  assert.equal(week.players.ronaldo.matches[0].opponentNote, OPPONENT_CONFLICT);
});

test("share cards use the ledger figures and keep Ronaldo first", () => {
  const cards = loadShareCards();
  const byId = Object.fromEntries(cards.map((card) => [card.id, card]));
  const ids = ["goals", "assists", "appearances", "trophies", "ballons", "hat-tricks", "head-to-head", "big-games", "road", "race", "anatomy", "charts", "compare"];
  assert.deepEqual(cards.map((card) => card.id), ids);
  // Figures that move with every refresh are checked against the generated data.
  const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
  const road = JSON.parse(readFileSync("data/generated/road-to-1000.json", "utf8"));
  const int = (value: number) => value.toLocaleString("en-US");
  for (const player of ["ronaldo", "messi"] as const) {
    const block = summary.players[player];
    assert.equal(byId.goals[player], int(block.goals_top_level));
    assert.equal(byId.assists[player], int(block.assists_top_level));
    assert.equal(byId.appearances[player], int(block.appearances_top_level));
    assert.equal(byId.road[`${player}Detail`], milestonePhrase(road.players[player].remaining, 1000));
  }
  assert.equal(byId["hat-tricks"].source.includes("Exactly three"), true);
  assert.equal(byId.charts.note, `${summary.retrieved_on.slice(0, 4)} is a partial year.`);
  for (const card of cards) {
    assert.match(card.ronaldo, /^[\d,.–]+$/, card.id);
    assert.match(card.messi, /^[\d,.–]+$/, card.id);
  }
  for (const card of cards) {
    assert.equal(mashed.test(`${card.label} ${card.ronaldo}`), false);
    assert.notEqual(card.label, "");
    assert.equal(card.image, `/og/${card.id}.png`);
  }
});

test("senior trophies ignore youth sides", () => {
  const count = seniorTrophies([
    { kind: "team", team: "Portugal", items: [{ competition: "Euro", detail: "2016" }] },
    { kind: "team", team: "Argentina U20", items: [{ competition: "World Youth", detail: "2005" }] },
    { kind: "individual", team: "Individual", items: [{ competition: "Ballon d'Or", detail: "2009, 2010" }] },
  ]);
  assert.equal(count, 1);
});

test("posting on X opens an intent and does not post", () => {
  const href = tweetIntent("Top-level career goals. Ronaldo 989, Messi 937.", "https://goat.clementadegbenro.com/");
  const url = new URL(href);
  assert.equal(url.origin + url.pathname, "https://twitter.com/intent/tweet");
  assert.equal(url.searchParams.get("text")?.includes("Ronaldo 989"), true);
  assert.equal(url.searchParams.get("url"), "https://goat.clementadegbenro.com/");
  assert.equal(href.includes("statuses/update"), false);
});

test("card art keeps Ronaldo left, Messi right, and separates the label", () => {
  const [card] = buildShareCards({
    summary: {
      retrieved_on: "2026-12-13",
      players: {
        ronaldo: { goals_top_level: 989, assists_top_level: 319, appearances_top_level: 1349, goals_per_game_top_level: 0.733 },
        messi: { goals_top_level: 937, assists_top_level: 468, appearances_top_level: 1187, goals_per_game_top_level: 0.789 },
      },
      big_games: { ronaldo: { ucl: { goals: 140 } }, messi: { ucl: { goals: 129 } } },
      charts: {
        ronaldo: { by_calendar_year: [{ key: "2026", value: 32 }] },
        messi: { by_calendar_year: [{ key: "2026", value: 41 }] },
      },
      multi_goal: { ronaldo: { top_level: { hat_trick: 56 } }, messi: { top_level: { hat_trick: 53 } } },
    },
    honours: { players: { ronaldo: { groups: [] }, messi: { groups: [] } } },
    individual: { events: [] },
    headToHead: {
      summary: {
        ronaldo: { wins: 11, draws: 9, losses: 16, goals: 21, assists: 1 },
        messi: { wins: 16, draws: 9, losses: 11, goals: 22, assists: 12 },
      },
    },
    road: { milestone: 1000, players: { ronaldo: { remaining: 11 }, messi: { remaining: 63 } } },
    viewStats: { players: { ronaldo: { non_penalty: 804 }, messi: { non_penalty: 822 } } },
  });
  const { svg, nodes } = renderCard(card, { crest: "", ronaldo: "", messi: "" });
  const ronaldo = nodes.find((node) => node.player === "ronaldo" && node.role === "value");
  const messi = nodes.find((node) => node.player === "messi" && node.role === "value");
  const label = nodes.find((node) => node.player === "ronaldo" && node.role === "label");
  assert.ok(ronaldo && messi && label);
  assert.ok(ronaldo.x < 600 && messi.x > 600);
  assert.ok(ronaldo.y - label.y >= 36);
  assert.equal(svg.includes("#F6AE00"), true);
  assert.equal(svg.includes("#00D8F6"), true);
  assert.equal(svg.includes("THE GOAT LEDGER"), true);
  assert.equal(svg.includes("goat.clementadegbenro.com"), true);
  assert.equal(svg.includes("GOALS989"), false);
  for (const node of nodes) assert.equal(mashed.test(node.text), false);
});
