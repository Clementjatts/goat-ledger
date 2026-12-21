import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { LEGENDS, STATS, type StatKey } from "../lib/legends.ts";

const KEYS = STATS.filter((stat) => !stat.rate).map((stat) => stat.key as StatKey);

test("every legend has every stat, and gaps are blank rather than zero", () => {
  for (const legend of LEGENDS) {
    for (const key of KEYS) {
      const cell = legend.stats[key];
      assert.ok(cell, `${legend.id}: missing ${key}`);
      if (cell.status === "not_recorded" || cell.status === "not_applicable") assert.equal(cell.value, null, `${legend.id}: ${key} gap has a value`);
      else assert.equal(typeof cell.value, "number", `${legend.id}: ${key} has no value`);
      if (cell.status === "partial") assert.ok(cell.note, `${legend.id}: partial ${key} needs a note`);
    }
  }
});

test("official totals add up from club and national team", () => {
  for (const legend of LEGENDS) {
    const s = legend.stats;
    assert.equal((s.club_goals.value ?? 0) + (s.intl_goals.value ?? 0), s.official_goals.value, `${legend.id}: goals`);
    const clubGoals = legend.clubs.reduce((sum, spell) => sum + (spell.goals ?? 0), 0);
    const nationGoals = legend.nations.reduce((sum, spell) => sum + (spell.goals ?? 0), 0);
    if (s.club_goals.status === "verified") assert.equal(clubGoals, s.club_goals.value, `${legend.id}: club spells`);
    assert.equal(nationGoals, s.intl_goals.value, `${legend.id}: national spells`);
  }
});

test("legend ids are unique and copy has no em dashes", () => {
  assert.equal(new Set(LEGENDS.map((legend) => legend.id)).size, LEGENDS.length);
  assert.ok(!JSON.stringify(LEGENDS).includes("\u2014"));
  assert.ok(!JSON.stringify(STATS).includes("\u2014"));
});

test("every legend has card and profile portrait webps", () => {
  for (const legend of LEGENDS) {
    for (const name of [`${legend.id}-card-800.webp`, `${legend.id}-cutout-glow.webp`]) {
      assert.ok(existsSync(join("public/players", name)), `missing ${name}`);
    }
  }
});
