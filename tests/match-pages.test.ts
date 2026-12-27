import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { findMatchPage, loadMatchPages, matchStage, scoreText } from "../lib/match-pages.ts";

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const headToHead = JSON.parse(readFileSync("data/generated/head-to-head.json", "utf8"));
const pages = loadMatchPages();
const all = [...pages.ronaldo, ...pages.messi];

test("every senior appearance has one page", () => {
  assert.equal(pages.ronaldo.length, summary.players.ronaldo.appearances_top_level);
  assert.equal(pages.messi.length, summary.players.messi.appearances_top_level);
  assert.equal(new Set(all.map((page) => page.slug)).size, all.length);
  for (const page of all) assert.match(page.slug, /^(ronaldo|messi)-\d{4}-\d\d-\d\d-[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("goals, assists and running totals agree with the logs", () => {
  for (const player of ["ronaldo", "messi"] as const) {
    const last = pages[player].at(-1)!;
    assert.equal(last.goalsAfter, summary.players[player].goals_top_level);
    assert.equal(last.assistsAfter, summary.players[player].assists_top_level);
    for (const page of pages[player]) {
      assert.equal(page.goals.length, page.log.goals, page.slug);
      assert.equal(page.assists.length, page.log.assists, page.slug);
    }
  }
});

test("both players link to each other wherever they met", () => {
  const met = pages.messi.filter((page) => page.rival);
  assert.equal(met.length, headToHead.summary.matches);
  for (const page of met) assert.equal(findMatchPage(page.rival!)?.rival, page.slug);
});

test("a known final reads correctly", () => {
  const page = findMatchPage("messi-2022-12-18-france")!;
  assert.equal(scoreText(page.log).includes("3–3"), true);
  assert.equal(matchStage(page.log, page.place), "Final");
  assert.equal(page.place?.manager, "Lionel Scaloni");
  assert.equal(page.shootout?.kick, "scored");
});

test("nearly every match has its ground and manager", () => {
  assert.ok(all.filter((page) => page.place?.stadium && page.place.manager).length >= all.length - 10);
});
