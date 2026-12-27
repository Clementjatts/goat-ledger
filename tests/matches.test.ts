import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadMatches, loadPenaltyDetails } from "../lib/matches.ts";

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const logs = loadMatches();
const details = loadPenaltyDetails();
const PLAYERS = ["ronaldo", "messi"] as const;

test("the match logs add up to the career totals", () => {
  for (const player of PLAYERS) {
    const rows = logs[player];
    const career = summary.players[player];
    const sum = (pick: (row: (typeof rows)[number]) => number) => rows.reduce((total, row) => total + pick(row), 0);
    assert.equal(rows.length, career.appearances_top_level);
    assert.equal(new Set(rows.map((row) => row.match_id)).size, rows.length);
    assert.equal(sum((row) => row.goals), career.goals_top_level);
    assert.equal(sum((row) => row.assists), career.assists_top_level);
    assert.equal(sum((row) => row.pens_scored), career.goals_penalty);
    for (const row of rows) {
      assert.ok(row.pens_taken >= row.pens_scored, row.match_id);
      assert.ok(!(row.red !== null && row.second_yellow !== null), row.match_id);
      assert.ok((row.goals_for ?? 0) >= row.goals, `${player} ${row.date}: scored more than his team`);
    }
  }
});

test("known penalty and card totals hold", () => {
  const sum = (player: (typeof PLAYERS)[number], pick: (row: (typeof logs)["messi"][number]) => number) => logs[player].reduce((total, row) => total + pick(row), 0);
  // Floors from 27 December 2026.
  assert.ok(sum("messi", (row) => row.pens_taken) >= 150 && sum("ronaldo", (row) => row.pens_taken) >= 224);
  assert.ok(sum("messi", (row) => (row.red === null ? 0 : 1)) >= 3);
  assert.ok(sum("ronaldo", (row) => (row.red === null && row.second_yellow === null ? 0 : 1)) >= 13);
});

test("shoot-out kicks are taken off the score", () => {
  const final = logs.messi.find((row) => row.date === "2022-12-18")!;
  assert.deepEqual([final.goals_for, final.goals_against, final.kicks_for, final.kicks_against], [3, 3, 4, 2]);
  const moscow = logs.ronaldo.find((row) => row.date === "2008-05-21")!;
  assert.deepEqual([moscow.goals_for, moscow.goals_against, moscow.kicks_for, moscow.kicks_against], [1, 1, 6, 5]);
  // A second leg: 2-1 on the night, lost on kicks.
  const bayern = logs.ronaldo.find((row) => row.date === "2012-04-25")!;
  assert.deepEqual([bayern.goals_for, bayern.goals_against, bayern.kicks_for, bayern.kicks_against], [2, 1, 1, 3]);
});

test("records entered by hand name their source", () => {
  const byHand = [
    details.shootouts.find((row) => row.date === "2008-05-21"),
    details.shootouts.find((row) => row.date === "2012-04-25"),
    details.misses.find((row) => row.outcome === "passed"),
  ];
  for (const row of byHand) assert.match(row?.source ?? "", /^https:\/\//);
});

test("penalty details belong to a match that has them", () => {
  for (const player of PLAYERS) {
    const byId = new Map(logs[player].map((row) => [row.match_id, row]));
    const count = new Map<string, number>();
    for (const miss of details.misses.filter((row) => row.player === player)) count.set(miss.match_id, (count.get(miss.match_id) ?? 0) + 1);
    for (const [id, misses] of count) {
      const row = byId.get(id);
      assert.ok(row && row.pens_taken - row.pens_scored === misses, `${player} ${id}`);
    }
    const shootouts = details.shootouts.filter((row) => row.player === player);
    assert.equal(new Set(shootouts.map((row) => row.match_id)).size, shootouts.length);
    for (const row of shootouts) assert.ok(byId.get(row.match_id)?.shootout, `${player} ${row.date}`);
  }
});
