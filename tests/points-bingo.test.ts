import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bingoSide, minuteCell, MONTH_DAYS, REGULAR_MINUTES } from "../lib/bingo.ts";
import { seniorGoals, type GoalRow, type PlayerKey } from "../lib/goal-stats.ts";
import { countsForPoints, pointsSide } from "../lib/points.ts";

const rows = (player: PlayerKey) => JSON.parse(readFileSync(`data/generated/goals-${player}.json`, "utf8")) as GoalRow[];
const row = (id: number, over: Partial<GoalRow>): GoalRow => ({
  id: `x-${id}`, number: id, date: "2012-03-01", team: "A", opponent: "B", venue: "H", competition: "LaLiga", category: "domestic_league",
  scope: "top_level", round: "8", minute: "10'", at_score: "1:0", final_score: "2:1", match_id: "m1", ...over,
});

test("points won is the actual result less the result without his goals", () => {
  const side = (list: Partial<GoalRow>[]) => pointsSide("messi", list.map((over, index) => row(index + 1, over)));
  assert.equal(side([{}]).points, 2, "2-1 becomes 1-1");
  assert.equal(side([{}, {}]).points, 3, "2-1 becomes 0-1");
  assert.equal(side([{ final_score: "1:1" }]).points, 1);
  assert.equal(side([{ final_score: "4:0" }]).points, 0);
  assert.equal(side([{ venue: "A", final_score: "1:2" }]).points, 2);
  assert.equal(side([{ venue: "A", final_score: "3:1" }]).points, 0);
});

test("only league rounds and groups count", () => {
  assert.ok(countsForPoints({ category: "domestic_league", round: "8" }));
  assert.ok(countsForPoints({ category: "continental", round: "Group Stage" }));
  assert.ok(!countsForPoints({ category: "domestic_league", round: "First Round" }));
  assert.ok(!countsForPoints({ category: "international_friendly", round: "1" }));
  assert.ok(!countsForPoints({ category: "domestic_cup", round: "Final" }));
});

test("points add up by competition, season and match", () => {
  for (const player of ["ronaldo", "messi"] as const) {
    const side = pointsSide(player, rows(player));
    const sum = (list: { points: number }[]) => list.reduce((total, line) => total + line.points, 0);
    assert.equal(sum(side.competitions), side.points);
    assert.equal(sum(side.seasons), side.points);
    assert.equal(side.lossToWin * 3 + side.drawToWin * 2 + side.lossToDraw, side.points);
    for (const match of side.matches) assert.ok(match.own >= match.goals && match.won <= 3, match.slug);
  }
});

test("bingo puts every goal on one date and one minute", () => {
  assert.equal(minuteCell("34'"), "34");
  assert.equal(minuteCell("45'+2"), "45+");
  assert.equal(minuteCell("90'+5"), "90+");
  assert.equal(minuteCell("90'"), "90");
  assert.equal(minuteCell("120'+1"), "120");
  assert.equal(minuteCell(null), null);
  assert.equal(MONTH_DAYS.flat().length, 366);
  assert.equal(REGULAR_MINUTES.length, 90);
  for (const player of ["ronaldo", "messi"] as const) {
    const side = bingoSide(player, rows(player));
    const total = seniorGoals(rows(player)).length;
    assert.equal(Object.values(side.days).flat().length, total);
    assert.ok(Object.values(side.minutes).flat().length >= total - 5);
    for (const key of Object.keys(side.days)) assert.ok(MONTH_DAYS.flat().includes(key), key);
  }
});
