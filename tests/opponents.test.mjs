import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildOpponentCatalog, filterOpponents, matchResult, normaliseOpponent, opponentSlug, sortOpponents } from "../lib/opponents.mjs";

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const ronaldoGoals = JSON.parse(readFileSync("data/generated/goals-ronaldo.json", "utf8"));
const messiGoals = JSON.parse(readFileSync("data/generated/goals-messi.json", "utf8"));
const ronaldoAssists = JSON.parse(readFileSync("data/generated/assists-ronaldo.json", "utf8"));
const messiAssists = JSON.parse(readFileSync("data/generated/assists-messi.json", "utf8"));

function goal(extra) {
  return {
    scope: "top_level",
    match_id: "1",
    date: "2012-01-01",
    season: "2011/12",
    team: "Real Madrid",
    opponent: "Sevilla FC",
    competition: "LaLiga",
    venue: "H",
    final_score: "2:0",
    ...extra,
  };
}

function assist(extra) {
  return {
    scope: "top_level",
    match_id: "9",
    date: "2013-02-02",
    season: "2012/13",
    team: "FC Barcelona",
    opponent: "Sevilla FC",
    competition: "LaLiga",
    venue: "A",
    ...extra,
  };
}

test("names collapse whitespace and nothing else", () => {
  assert.equal(normaliseOpponent("  FC   Barcelona "), "FC Barcelona");
  assert.equal(normaliseOpponent("Netherlands U17"), "Netherlands U17");
  assert.notEqual(opponentSlug("Netherlands U17"), opponentSlug("Netherlands"));
  assert.equal(opponentSlug("Atlético de Madrid"), "atletico-de-madrid");
  assert.notEqual(opponentSlug("RCD Espanyol Barcelona"), opponentSlug("RCD Espanyol B"));
});

test("the scoreline follows venue, extra time and penalties", () => {
  assert.equal(matchResult("H", "2:1"), "win");
  assert.equal(matchResult("A", "2:1"), "loss");
  assert.equal(matchResult("H", "1:1"), "draw");
  assert.equal(matchResult("A", "2:1 AET"), "loss");
  assert.equal(matchResult("H", "6:5 on pens"), "win");
  assert.equal(matchResult("A", "5:6 on pens"), "win");
  assert.equal(matchResult("N", "1:0"), "unknown");
  assert.equal(matchResult("H", null), "unknown");
});

test("aggregation dedupes a match, keeps youth apart, and marks assist-only results", () => {
  const catalog = buildOpponentCatalog({
    ronaldoGoals: [
      goal({ match_id: "1" }),
      goal({ match_id: "1", minute: "70'" }),
      goal({ match_id: "2", date: "2012-05-01", opponent: "Netherlands", final_score: "1:1", venue: "A" }),
      goal({ scope: "youth", match_id: "y", opponent: "Netherlands U17", team: "Portugal U17" }),
      goal({ match_id: "3", date: "2008-05-21", opponent: "Chelsea FC", final_score: "6:5 on pens", venue: "H" }),
    ],
    ronaldoAssists: [
      assist({ match_id: "1", team: "Real Madrid", opponent: "Sevilla FC" }),
      assist({ match_id: "4", date: "2014-03-03", opponent: "Getafe CF", team: "Real Madrid" }),
    ],
    messiGoals: [
      goal({ match_id: "8", team: "FC Barcelona", opponent: "Sevilla FC", final_score: "1:0", venue: "A" }),
    ],
    messiAssists: [
      assist({ match_id: "8", opponent: "Sevilla FC" }),
    ],
    careerAppearances: { ronaldo: 10, messi: 10 },
  });
  const sevilla = catalog.opponents.find((row) => row.name === "Sevilla FC");
  assert.ok(sevilla.shared);
  assert.equal(sevilla.ronaldo.goals, 2);
  assert.equal(sevilla.ronaldo.assists, 1);
  assert.equal(sevilla.ronaldo.appearances, 1);
  assert.equal(sevilla.ronaldo.wins, 1);
  assert.equal(sevilla.messi.goals, 1);
  assert.equal(sevilla.messi.assists, 1);
  assert.equal(sevilla.messi.losses, 1);
  const netherlands = catalog.opponents.find((row) => row.name === "Netherlands");
  const youth = catalog.opponents.find((row) => row.name === "Netherlands U17");
  assert.equal(netherlands.ronaldo.draws, 1);
  assert.equal(youth, undefined);
  const getafe = catalog.opponents.find((row) => row.name === "Getafe CF");
  assert.equal(getafe.ronaldo.goals, 0);
  assert.equal(getafe.ronaldo.assists, 1);
  assert.equal(getafe.ronaldo.appearances, 1);
  assert.equal(getafe.ronaldo.unknown, 1);
  assert.equal(getafe.shared, false);
  const chelsea = catalog.matches[catalog.opponents.find((row) => row.name === "Chelsea FC").slug].ronaldo[0];
  assert.equal(chelsea.result, "win");
  assert.equal(chelsea.score, "6–5 pens");
  const spaced = buildOpponentCatalog({
    ronaldoGoals: [goal({ opponent: "FC   Barcelona" }), goal({ opponent: "FC Barcelona", match_id: "2" })],
  });
  assert.equal(spaced.opponents.length, 1);
  assert.equal(spaced.opponents[0].name, "FC Barcelona");
  assert.equal(spaced.opponents[0].ronaldo.goals, 2);
  assert.equal(spaced.opponents[0].ronaldo.appearances, 2);
});

test("search, shared filter and sort are stable", () => {
  const catalog = buildOpponentCatalog({
    ronaldoGoals: [goal({ opponent: "Sevilla FC" }), goal({ match_id: "2", opponent: "Getafe CF" })],
    messiGoals: [goal({ match_id: "3", team: "FC Barcelona", opponent: "Sevilla FC" })],
  });
  assert.equal(filterOpponents(catalog.opponents, { q: "sev" }).length, 1);
  assert.equal(filterOpponents(catalog.opponents, { shared: true }).length, 1);
  const byName = sortOpponents(catalog.opponents, "name", "asc").map((row) => row.name);
  assert.deepEqual(byName, ["Getafe CF", "Sevilla FC"]);
  const byMessi = sortOpponents(catalog.opponents, "messi-goals", "desc").map((row) => row.name);
  assert.equal(byMessi[0], "Sevilla FC");
});

test("the committed logs agree with the catalog and stay partial", () => {
  const catalog = buildOpponentCatalog({
    ronaldoGoals,
    messiGoals,
    ronaldoAssists,
    messiAssists,
    careerAppearances: {
      ronaldo: summary.players.ronaldo.appearances_top_level,
      messi: summary.players.messi.appearances_top_level,
    },
  });
  assert.equal(catalog.coverage.ronaldo.goals, summary.players.ronaldo.goals_top_level);
  assert.equal(catalog.coverage.messi.goals, summary.players.messi.goals_top_level);
  assert.equal(catalog.coverage.ronaldo.assists, summary.players.ronaldo.assists_top_level);
  assert.equal(catalog.coverage.messi.assists, summary.players.messi.assists_top_level);
  assert.ok(catalog.coverage.ronaldo.matches < summary.players.ronaldo.appearances_top_level);
  assert.ok(catalog.coverage.messi.matches < summary.players.messi.appearances_top_level);
  assert.ok(catalog.coverage.shared > 0);
  const slugs = catalog.opponents.map((row) => row.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  const barcelona = catalog.opponents.find((row) => row.name === "FC Barcelona");
  const rawBarcelona = ronaldoGoals.filter((row) => row.scope === "top_level" && row.opponent === "FC Barcelona").length;
  assert.equal(barcelona.ronaldo.goals, rawBarcelona);
  assert.equal(barcelona.messi.appearances, 0);
  const chelsea = catalog.matches[catalog.opponents.find((row) => row.slug === "chelsea-fc").slug].ronaldo.find((match) => match.date === "2008-05-21");
  assert.equal(chelsea.result, "win");
  assert.equal(chelsea.score, "6–5 pens");
  const final = catalog.matches[catalog.opponents.find((row) => row.name === "France").slug].messi.find((match) => match.date === "2022-12-18");
  assert.equal(final.result, "win");
  assert.ok(catalog.opponents.some((row) => row.shared && row.slug === "sevilla-fc"));
});
