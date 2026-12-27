import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BUCKET_KINDS, bucketsForGoal, detailCoverage, loadBuckets } from "../lib/goal-details.ts";

const buckets = loadBuckets();
const find = (kind: (typeof BUCKET_KINDS)[number], name: string) => buckets[kind].find((row) => row.name === name)!;

test("nearly every senior goal has its goalkeeper, ground, manager and shirt", () => {
  const { covered, senior } = detailCoverage();
  // A few goals can wait on the source, but no more than that.
  assert.ok(covered >= senior - 10, `${covered} of ${senior}`);
  for (const kind of BUCKET_KINDS) {
    const total = buckets[kind].reduce((sum, row) => sum + row.total, 0);
    assert.ok(total >= covered - 10 && total <= covered, `${kind}: ${total}`);
  }
});

test("each detail record belongs to the goal on that date", () => {
  const { goals: records } = JSON.parse(readFileSync("data/generated/goal-details.json", "utf8"));
  const dates = new Set<string>();
  for (const player of ["ronaldo", "messi"]) {
    for (const row of JSON.parse(readFileSync(`data/generated/goals-${player}.json`, "utf8"))) dates.add(`${player}|${row.match_id}|${row.date}`);
  }
  const keys = records.map((row: { player: string; match_id: string; goal_in_match: number }) => `${row.player}|${row.match_id}|${row.goal_in_match}`);
  assert.equal(new Set(keys).size, keys.length);
  for (const row of records) assert.ok(dates.has(`${row.player}|${row.match_id}|${row.date}`), `${row.player} ${row.date}`);
});

test("addresses are unique and plain", () => {
  for (const kind of BUCKET_KINDS) {
    const slugs = buckets[kind].map((row) => row.slug);
    assert.equal(new Set(slugs).size, slugs.length, kind);
    for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
});

test("known facts hold", () => {
  assert.ok(find("stadium", "Camp Nou").goals.messi.length >= 396);
  assert.ok(find("manager", "Alex Ferguson").goals.ronaldo.length === 118);
  assert.equal(find("manager", "Pep Guardiola").goals.messi.length, 211);
  // Exeter and Newcastle play at grounds with nearly the same name.
  assert.equal(find("stadium", "St James Park").city, "Exeter");
  assert.equal(find("stadium", "St James' Park").city, "Newcastle upon Tyne");
  assert.equal(bucketsForGoal("messi-1")?.shirt?.name, "30");
});
