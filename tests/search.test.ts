import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { groupFor, NAV_GROUPS, relatedLinks } from "../lib/nav.ts";
import { prepareSearch, searchHits, searchTokens } from "../lib/search.mjs";

execFileSync(process.execPath, ["--experimental-strip-types", "scripts/copy-data.mjs"]);
const index = prepareSearch(JSON.parse(readFileSync("public/data/search-index.json", "utf8")));
const find = (query: string, limit = 12) => searchHits(index, query, limit);

test("words match in any order and without accents", () => {
  const messi = find("messi sevilla", 100);
  assert.ok(messi.length > 20);
  assert.ok(messi.some((hit) => /^Messi goal \d+ vs Sevilla FC$/.test(hit.label)));
  assert.ok(find("sevilla messi").length > 0);
  assert.equal(find("atletico")[0].label, "Atlético de Madrid");
});

test("legends and both players are found by name", () => {
  assert.equal(find("pele")[0].href, "/profile/pele/");
  assert.equal(find("di stefano")[0].href, "/profile/di-stefano/");
  assert.ok(find("lionel messi").some((hit) => hit.href === "/profile/messi/"));
  assert.ok(find("cr7").some((hit) => hit.href === "/profile/ronaldo/"));
});

test("a season is found however it is written", () => {
  for (const text of ["2011/12", "2011-12", "2011-2012", "11/12"]) {
    assert.equal(find(text)[0].href, "/season/2011-12/", text);
  }
  assert.equal(find("2012")[0].href, "/year/2012/");
});

test("nicknames reach the ledger's own names", () => {
  assert.ok(find("el clasico").length > 0);
  assert.ok(find("ucl final").length > 0);
  assert.deepEqual(searchTokens("Messi vs PSG"), ["messi", "paris", "saint-germain"]);
  assert.equal(find("hat tricks")[0].href, "/multi-goal-games/");
  assert.equal(find("zzzz").length, 0);
});

test("an assist opens the log filtered to that match", () => {
  const hit = find("messi assist sevilla")[0];
  assert.match(hit.href, /^\/assists\/messi\/\?.*opponent=Sevilla/);
});

test("every menu and related link has a page", () => {
  const links = NAV_GROUPS.flatMap((group) => group.links);
  assert.equal(new Set(links.map((link) => link.href)).size, links.length);
  for (const { href } of links) {
    const [, section, detail] = href.split("/");
    const file = detail ? `app/${section}/[player]/page.tsx` : `app/${section}/page.tsx`;
    assert.ok(existsSync(file), href);
    assert.equal(relatedLinks(`${href}/`).length, 3, href);
  }
  assert.equal(relatedLinks("/profile/pele/").length, 3);
  assert.equal(relatedLinks("/opponents/sevilla-fc/").length, 3);
  assert.equal(relatedLinks("/").length, 0);
  assert.equal(groupFor("/goal/messi-500/"), "goals");
  assert.equal(groupFor("/opponents/sevilla-fc/"), "matches");
  assert.equal(groupFor("/season/2011-12/"), "matches");
  assert.equal(relatedLinks("/year/2012/").length, 3);
  assert.equal(groupFor("/"), null);
});
