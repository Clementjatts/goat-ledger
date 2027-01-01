import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildMilestones, groupSpine, momentCounts, seasonMatches } from "../lib/milestones.mjs";

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const goals = {
  ronaldo: JSON.parse(readFileSync("data/generated/goals-ronaldo.json", "utf8")),
  messi: JSON.parse(readFileSync("data/generated/goals-messi.json", "utf8")),
};
const assists = {
  ronaldo: JSON.parse(readFileSync("data/generated/assists-ronaldo.json", "utf8")),
  messi: JSON.parse(readFileSync("data/generated/assists-messi.json", "utf8")),
};
const honours = JSON.parse(readFileSync("data/generated/honours.json", "utf8"));
const individual = JSON.parse(readFileSync("data/generated/individual-honours.json", "utf8"));
const compare = JSON.parse(readFileSync("data/generated/compare-index.json", "utf8"));

const model = buildMilestones({
  goals,
  assists,
  honours,
  individual,
  matches: compare.players,
});

function top(player) {
  return goals[player]
    .filter((goal) => goal.scope === "top_level" && goal.date)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.source_order ?? 0) - (b.source_order ?? 0) || String(a.id).localeCompare(String(b.id)));
}

test("goal milestones are the first goal and every 100th top-level goal", () => {
  for (const player of ["ronaldo", "messi"]) {
    const rows = top(player);
    const marks = model.events.filter((event) => event.player === player && event.kind === "goal");
    const expected = rows.filter((_, index) => index + 1 === 1 || (index + 1) % 100 === 0);
    assert.equal(marks.length, expected.length);
    assert.equal(marks[0].title, "First goal");
    assert.equal(marks[0].date, rows[0].date);
    assert.equal(marks[0].opponent, rows[0].opponent);
    const hundred = marks.find((event) => event.count === 100);
    assert.equal(hundred.date, rows[99].date);
    assert.equal(hundred.opponent, rows[99].opponent);
    assert.equal(hundred.competition, rows[99].competition);
    assert.ok(marks.every((event) => event.date && event.opponent && event.competition));
    assert.equal(marks.at(-1).count < summary.players[player].goals_top_level || marks.at(-1).count === summary.players[player].goals_top_level, true);
    assert.equal(marks.some((event) => event.count > summary.players[player].goals_top_level), false);
  }
});

test("every team honour is on the timeline, with a final date only when the log has one", () => {
  const trophies = model.events.filter((event) => event.kind === "trophy");
  // Floors, as of 24 December 2026: a new trophy must not fail the weekly refresh.
  assert.ok(trophies.filter((event) => event.player === "ronaldo").length >= 36);
  assert.ok(trophies.filter((event) => event.player === "messi" && !event.youth).length >= 45);
  assert.equal(trophies.filter((event) => event.player === "messi" && event.youth).length, 2);
  assert.equal(model.coverage.ronaldo.senior, trophies.filter((event) => event.player === "ronaldo" && !event.youth).length);
  assert.equal(model.coverage.messi.senior, trophies.filter((event) => event.player === "messi" && !event.youth).length);
  const ronaldoCup = trophies.find((event) => event.player === "ronaldo" && event.date === "2011-04-20");
  assert.equal(ronaldoCup.title, "Copa del Rey");
  assert.equal(ronaldoCup.opponent, "FC Barcelona");
  assert.equal(ronaldoCup.partial, false);
  assert.equal(trophies.some((event) => event.date === "2013-05-17"), false);
  const messiFinal = trophies.find((event) => event.player === "messi" && event.date === "2022-12-18");
  assert.equal(messiFinal.title, "FIFA World Cup");
  assert.equal(messiFinal.opponent, "France");
  const league = trophies.find((event) => event.player === "ronaldo" && event.title === "Premier League" && event.seasonLabel === "2007/08");
  assert.equal(league.date, null);
  assert.equal(league.partial, true);
  assert.equal(league.sort, "2008-06-32");
  assert.match(league.note, /Season-dated/);
  for (const event of trophies) {
    if (event.date) {
      const source = goals[event.player].find((goal) => goal.date === event.date && goal.final_match && goal.scope === "top_level" && goal.opponent === event.opponent);
      assert.ok(source, event.id);
    } else {
      assert.ok(event.seasonLabel, event.id);
      assert.equal(event.partial, true);
    }
  }
});

test("Ballons d'Or use the honours year and no invented ceremony date", () => {
  const ballons = model.events.filter((event) => event.kind === "ballon");
  const source = individual.events.filter((event) => event.family === "ballon");
  assert.equal(ballons.length, source.length);
  assert.ok(ballons.every((event) => event.date === null && event.partial && event.awardYear));
  assert.equal(ballons.some((event) => /Dream Team/.test(event.title)), false);
  assert.equal(seasonMatches("2010–11", { season: "2010/11", date: "2011-04-20" }), true);
  assert.equal(seasonMatches("2023", { season: "2022/23", date: "2023-08-12" }), true);
  assert.equal(seasonMatches("2012–13", { season: "2010/11", date: "2011-04-20" }), false);
});

test("debuts are the first club match and the first international", () => {
  for (const player of ["ronaldo", "messi"]) {
    const rows = [...compare.players[player]].sort((a, b) => a.date.localeCompare(b.date));
    const debuts = model.events.filter((event) => event.player === player && event.kind === "debut");
    assert.equal(debuts.find((event) => event.title === "Club debut").date, rows.find((row) => !row.country).date);
    assert.equal(debuts.find((event) => event.title === "International debut").date, rows.find((row) => row.country).date);
    assert.ok(debuts.every((event) => event.competition));
    assert.ok(debuts.every((event) => event.partial === !event.opponent));
  }
});

test("each filter count equals the paged spine total, and no mark is dropped", () => {
  const counts = momentCounts(model.events);
  for (const kind of ["all", "goal", "trophy", "ballon", "debut"]) {
    const filtered = kind === "all" ? model.events : model.events.filter((event) => event.kind === kind);
    const rows = groupSpine(filtered);
    const shown = rows.flatMap((row) => [...row.ronaldo, ...row.messi]);
    assert.equal(counts[kind], rows.length, kind);
    assert.equal(shown.length, filtered.length, kind);
    assert.deepEqual(shown.map((event) => event.id).sort(), filtered.map((event) => event.id).sort());
  }
  assert.ok(counts.all >= 104);
  assert.ok(model.events.length >= 120);
});

test("the spine keeps Ronaldo on the left and Messi on the right", () => {
  const rows = groupSpine(model.events);
  assert.ok(rows.length > 50);
  assert.ok(rows.every((row) => row.ronaldo.every((event) => event.player === "ronaldo")));
  assert.ok(rows.every((row) => row.messi.every((event) => event.player === "messi")));
  const sorts = rows.map((row) => row.sort);
  assert.deepEqual(sorts, [...sorts].sort());
});
