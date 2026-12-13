import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const goals = JSON.parse(readFileSync("data/generated/goals-ronaldo.json", "utf8"));

test("headline totals stay on the committed log", () => {
  assert.equal(summary.players.ronaldo.goals_top_level, 989);
  assert.equal(summary.players.messi.goals_top_level, 937);
  assert.equal(summary.players.ronaldo.assists_top_level, 319);
  assert.equal(summary.players.messi.assists_top_level, 468);
  assert.equal(summary.players.ronaldo.appearances_top_level, 1349);
  assert.equal(summary.players.messi.appearances_top_level, 1187);
});

test("both players expose the same summary fields", () => {
  const ronaldo = Object.keys(summary.players.ronaldo).sort();
  const messi = Object.keys(summary.players.messi).sort();
  assert.deepEqual(ronaldo, messi);
});

test("watch links are searches, not video ids", () => {
  const sample = goals.slice(0, 40);
  assert.ok(sample.every((row) => row.watch.kind === "youtube_search"));
  assert.ok(sample.every((row) => !String(row.watch.url).includes("watch?v=")));
});

test("the December goal is in the log", () => {
  const hit = goals.find((row) => row.date === "2026-12-12" && row.minute === "58'");
  assert.ok(hit);
  assert.equal(hit.opponent, "Al-Shabab FC");
  assert.equal(hit.scope, "top_level");
  assert.equal(hit.assisted_by, "João Félix");
});
