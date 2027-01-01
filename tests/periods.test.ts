import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadPeriods, PERIOD_PLAYERS, seasonLabel, seasonStart } from "../lib/periods.ts";

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const periods = loadPeriods();
const get = (kind: "season" | "year", slug: string) => periods[kind].find((row) => row.slug === slug)!;

test("seasons and years each add up to the career totals", () => {
  for (const kind of ["season", "year"] as const) {
    for (const player of PERIOD_PLAYERS) {
      const sum = (pick: (side: (typeof periods)["season"][number]["sides"]["messi"]) => number) =>
        periods[kind].reduce((total, row) => total + pick(row.sides[player]), 0);
      const career = summary.players[player];
      assert.equal(sum((side) => side.goals), career.goals_top_level);
      assert.equal(sum((side) => side.goalList.length), career.goals_top_level);
      assert.equal(sum((side) => side.assists), career.assists_top_level);
      assert.equal(sum((side) => side.matches), career.appearances_top_level);
      assert.equal(sum((side) => side.hatTricks), career.hat_tricks);
      assert.equal(sum((side) => side.penalties), career.goals_penalty);
      assert.equal(sum((side) => side.club.goals + side.country.goals), career.goals_top_level);
    }
  }
});

test("well-known totals come out right", () => {
  assert.equal(get("year", "2012").sides.messi.goals, 91);
  assert.equal(get("year", "2013").sides.ronaldo.goals, 69);
  assert.equal(get("season", "2011-12").sides.messi.club.goals, 73);
  assert.equal(get("season", "2011-12").sides.ronaldo.club.goals, 60);
});

test("summer tournaments and the late 2019/20 season stay together", () => {
  const start = (date: string, category: string, competition = "") => seasonStart({ date, category, competition });
  assert.equal(start("2016-07-10", "international_tournament", "UEFA Euro"), 2015);
  assert.equal(start("2020-08-14", "continental", "UEFA Champions League"), 2019);
  assert.equal(start("2020-09-05", "international_tournament", "UEFA Nations League A"), 2020);
  assert.equal(start("2022-12-18", "international_tournament", "World Cup"), 2022);
  assert.equal(start("2025-07-05", "domestic_league", "Major League Soccer"), 2025);
  assert.equal(seasonLabel(2009), "2009/10");
});

test("the goal and assist logs use the same seasons as the season pages", () => {
  for (const player of PERIOD_PLAYERS) {
    for (const log of ["goals", "assists"]) {
      const rows = JSON.parse(readFileSync(`data/generated/${log}-${player}.json`, "utf8")) as { date: string; category: string; competition: string; season: string; season_id: number; scope: string }[];
      for (const row of rows) {
        assert.equal(row.season_id, seasonStart(row), `${log} ${player} ${row.date}`);
        assert.equal(row.season, seasonLabel(row.season_id));
      }
      const senior = rows.filter((row) => row.scope === "top_level");
      for (const period of periods.season) {
        const count = senior.filter((row) => row.season === period.label).length;
        assert.equal(count, period.sides[player][log as "goals" | "assists"], `${log} ${player} ${period.label}`);
      }
    }
  }
});

test("record lines carry the group they belong to", () => {
  const { players } = JSON.parse(readFileSync("data/generated/records.json", "utf8"));
  for (const player of PERIOD_PLAYERS) {
    const names = new Set<string>(players[player].items.map((item: { section: string }) => item.section));
    assert.ok(names.has("World records") && names.has("European records") && names.size >= 5, [...names].join(", "));
    for (const name of names) assert.doesNotMatch(name, /performances|titles and awards/i);
  }
});
