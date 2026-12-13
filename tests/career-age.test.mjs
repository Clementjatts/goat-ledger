import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  ageIndex,
  ageParts,
  buildCurves,
  dateAtAge,
  formatAge,
  leadAt,
  leadSegments,
  londonISO,
  lookup,
  readoutLine,
} from "../lib/career-age.mjs";

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const compare = JSON.parse(readFileSync("data/generated/compare-index.json", "utf8"));
const dob = {
  ronaldo: summary.players.ronaldo.dob,
  messi: summary.players.messi.dob,
};
const curves = buildCurves(compare.players, dob);
const asOf = summary.retrieved_on;

test("age is completed years and days since the birthday", () => {
  assert.equal(dateAtAge("1985-02-05", 25, 0), "2010-02-05");
  const onBirthday = ageParts("1985-02-05", "2010-02-05");
  assert.equal(onBirthday.years, 25);
  assert.equal(onBirthday.days, 0);
  const dayBefore = ageParts("1985-02-05", "2010-02-04");
  assert.equal(dayBefore.years, 24);
  assert.equal(dayBefore.days, Math.round((Date.UTC(2010, 1, 4) - Date.UTC(2009, 1, 5)) / 86400000));
  const later = ageParts("1985-02-05", "2010-06-25");
  assert.equal(later.years, 25);
  assert.equal(later.days, Math.round((Date.UTC(2010, 5, 25) - Date.UTC(2010, 1, 5)) / 86400000));
  assert.equal(dateAtAge("1985-02-05", later.years, later.days), "2010-06-25");
  assert.equal(formatAge(25, 140), "25y 140d");
});

test("London dates cross midnight in summer time", () => {
  assert.equal(londonISO(new Date("2026-12-13T12:00:00Z")), "2026-12-13");
  assert.equal(londonISO(new Date("2026-07-13T23:30:00Z")), "2026-07-14");
});

test("same-age curves match the committed career totals", () => {
  for (const player of ["ronaldo", "messi"]) {
    const last = curves[player].at(-1);
    const row = summary.players[player];
    assert.equal(last.goals, row.goals_top_level);
    assert.equal(last.nonPenalty, row.goals_top_level - row.goals_penalty);
    assert.equal(last.assists, row.assists_top_level);
    assert.equal(last.appearances, row.appearances_top_level);
    assert.equal(curves[player].length, row.appearances_top_level);
  }
});

test("curves stay monotonic and share an age index", () => {
  for (const player of ["ronaldo", "messi"]) {
    let previous = curves[player][0];
    for (const point of curves[player]) {
      assert.ok(point.goals >= previous.goals);
      assert.ok(point.assists >= previous.assists);
      assert.ok(point.appearances >= previous.appearances);
      assert.equal(point.index, ageIndex(point.years, point.days));
      previous = point;
    }
  }
});

test("a lookup holds the total after the last match and stops after the ledger date", () => {
  const messiNow = ageParts(dob.messi, asOf);
  const messi = lookup(curves.messi, dob.messi, messiNow.years, messiNow.days, asOf, "goals");
  assert.equal(messi.value, summary.players.messi.goals_top_level);
  assert.equal(messi.status, "held");
  const ronaldoNow = ageParts(dob.ronaldo, asOf);
  const ronaldo = lookup(curves.ronaldo, dob.ronaldo, ronaldoNow.years, ronaldoNow.days, asOf, "goals");
  assert.equal(ronaldo.value, summary.players.ronaldo.goals_top_level);
  const messiAtRonaldo = lookup(curves.messi, dob.messi, ronaldoNow.years, ronaldoNow.days, asOf, "goals");
  assert.equal(messiAtRonaldo.status, "ahead");
  assert.equal(messiAtRonaldo.value, null);
  const early = lookup(curves.messi, dob.messi, 17, 0, asOf, "goals");
  assert.equal(early.value, 0);
  assert.equal(early.status, "before");
});

test("the readout keeps a space between the name and the figure", () => {
  const line = readoutLine("25y 140d", "160 goals", "279 goals");
  assert.equal(line, "At 25y 140d: Ronaldo 160 goals, Messi 279 goals");
  assert.equal(/\bRonaldo \d/.test(line), true);
  assert.equal(/[A-Za-z]\d{3}/.test(line.replace(/\d+y/g, "")), false);
});

test("lead segments follow the totals and do not invent a winner", () => {
  const dob = "1980-01-01";
  const left = [
    { date: dateAtAge(dob, 0, 100), index: 100, goals: 1 },
    { date: dateAtAge(dob, 0, 200), index: 200, goals: 2 },
  ];
  const right = [{ date: dateAtAge(dob, 0, 150), index: 150, goals: 5 }];
  const segments = leadSegments(left, right, dob, dob, 100, 220, "goals", "2099-01-01");
  assert.equal(segments[0].leader, "ronaldo");
  assert.ok(segments.some((segment) => segment.leader === "messi" && segment.fromIndex === 150));
  assert.equal(leadAt(4, 4), "level");
  assert.equal(leadAt(null, 2), "messi");
});
