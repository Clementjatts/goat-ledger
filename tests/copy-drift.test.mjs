import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

// Figures that come from the generated data must be read from it, not typed
// into the page copy. Otherwise a data refresh leaves the site contradicting
// itself. This test fails if any of the current headline totals, or the
// retrieval date, appears as a literal in the source.

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function sources(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sources(path, out);
    else if (/\.(tsx?|mjs)$/.test(name) && !name.endsWith(".d.mts")) out.push(path);
  }
  return out;
}

const files = ["app", "components", "lib"].flatMap((dir) => sources(dir));

test("headline totals are not typed into the copy", () => {
  const values = new Set();
  for (const player of ["ronaldo", "messi"]) {
    const row = summary.players[player];
    for (const key of ["goals_top_level", "assists_top_level", "appearances_top_level"]) values.add(row[key]);
    for (const value of Object.values(row.goals_by_category)) values.add(value);
  }
  const big = [...values].filter((value) => value >= 500);
  const hits = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const value of big) {
      const plain = String(value);
      const grouped = value.toLocaleString("en-GB");
      const pattern = new RegExp(`(?<![\\w.#-])(${plain}|${grouped.replace(",", "\\,")})(?![\\w.%-])`);
      const prose = text.split("\n").filter((line) => pattern.test(line) && /[A-Za-z]{3,} [A-Za-z]{3,}/.test(line));
      for (const line of prose) hits.push(`${file}: ${value}: ${line.trim().slice(0, 100)}`);
    }
  }
  assert.deepEqual(hits, []);
});

test("the retrieval date is not typed into the copy", () => {
  const [year, month, day] = summary.retrieved_on.split("-").map(Number);
  const long = `${day} ${MONTHS[month - 1]} ${year}`;
  const hits = files.filter((file) => readFileSync(file, "utf8").includes(long));
  assert.deepEqual(hits, []);
});
