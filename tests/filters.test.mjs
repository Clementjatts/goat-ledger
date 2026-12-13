import assert from "node:assert/strict";
import test from "node:test";
import {
  applyLedgerQuery,
  emptyLedgerQuery,
  filterLedgerRows,
  ledgerQueryActive,
  minuteValue,
  parseLedgerQuery,
  serializeLedgerQuery,
} from "../lib/ledger-query.mjs";

const country = "Portugal";

function row(extra) {
  return {
    scope: "top_level",
    team: "Real Madrid",
    opponent: "FC Barcelona",
    competition: "LaLiga",
    season: "2011/12",
    venue: "H",
    minute: "40'",
    type_simple: "left",
    assisted_by: "Karim Benzema",
    date: "2012-04-21",
    ...extra,
  };
}

test("minute value adds stoppage", () => {
  assert.equal(minuteValue("40'"), 40);
  assert.equal(minuteValue("90'"), 90);
  assert.equal(minuteValue("90'+5"), 95);
  assert.equal(minuteValue("45'+2"), 47);
  assert.equal(minuteValue("120'"), 120);
  assert.equal(minuteValue(""), null);
});

test("query string round-trips and omits defaults", () => {
  const raw = "?competition=LaLiga&season=2014%2F15&team=Real+Madrid&opponent=Atl%C3%A9tico+de+Madrid&venue=away&type=header&minute=80-120&q=barca&scope=all&assistedBy=Karim+Benzema&page=3";
  const query = parseLedgerQuery(raw);
  assert.equal(query.competition, "LaLiga");
  assert.equal(query.season, "2014/15");
  assert.equal(query.team, "Real Madrid");
  assert.equal(query.opponent, "Atlético de Madrid");
  assert.equal(query.venue, "away");
  assert.equal(query.type, "header");
  assert.equal(query.minuteFrom, 80);
  assert.equal(query.minuteTo, 120);
  assert.equal(query.q, "barca");
  assert.equal(query.scope, "all");
  assert.equal(query.assistedBy, "Karim Benzema");
  assert.equal(serializeLedgerQuery(query), "?competition=LaLiga&season=2014%2F15&team=Real+Madrid&opponent=Atl%C3%A9tico+de+Madrid&venue=away&type=header&minute=80-120&q=barca&scope=all&assistedBy=Karim+Benzema");
  assert.equal(serializeLedgerQuery(emptyLedgerQuery()), "");
  assert.equal(ledgerQueryActive(emptyLedgerQuery()), false);
  assert.equal(ledgerQueryActive(query), true);
});

test("legacy club and side params still parse", () => {
  const query = parseLedgerQuery("?club=Juventus+FC&side=club&venue=H&type=all");
  assert.equal(query.team, "Juventus FC");
  assert.equal(query.side, "club");
  assert.equal(query.venue, "home");
  assert.equal(query.type, "");
});

test("an inverted minute range is swapped", () => {
  const query = parseLedgerQuery("?minute=120-80");
  assert.equal(query.minuteFrom, 80);
  assert.equal(query.minuteTo, 120);
  const open = parseLedgerQuery("?minute=85-");
  assert.equal(open.minuteFrom, 85);
  assert.equal(open.minuteTo, null);
});

test("applying filters keeps unknown params and clears the page", () => {
  const next = applyLedgerQuery("?page=4&video=1&competition=Serie+A", { ...emptyLedgerQuery(), opponent: "AC Milan", venue: "away" });
  const params = new URLSearchParams(next.slice(1));
  assert.equal(params.get("video"), "1");
  assert.equal(params.get("opponent"), "AC Milan");
  assert.equal(params.get("venue"), "away");
  assert.equal(params.get("competition"), null);
  assert.equal(params.get("page"), null);
});

test("filters combine and the search ignores the assister", () => {
  const rows = [
    row({}),
    row({ opponent: "Sevilla FC", venue: "A", minute: "90'+5", type_simple: "header", competition: "Copa del Rey", season: "2012/13" }),
    row({ scope: "youth", team: "Portugal U17", opponent: "England U17", competition: "International Friendlies" }),
    row({ team: "Portugal", opponent: "Spain", competition: "World Cup", season: "2018", venue: "A", type_simple: "penalty", minute: "88'" }),
    row({ opponent: "Atlético de Madrid", assisted_by: "Ángel Di María", minute: "12'" }),
  ];
  const base = emptyLedgerQuery();
  assert.equal(filterLedgerRows(rows, base, { country }).length, 4);
  assert.equal(filterLedgerRows(rows, { ...base, scope: "all" }, { country }).length, 5);
  assert.equal(filterLedgerRows(rows, { ...base, competition: "LaLiga" }, { country }).length, 2);
  assert.equal(filterLedgerRows(rows, { ...base, season: "2012/13" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, team: "Portugal" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, side: "country" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, side: "club" }, { country }).length, 3);
  assert.equal(filterLedgerRows(rows, { ...base, opponent: "Sevilla FC" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, venue: "away" }, { country }).length, 2);
  assert.equal(filterLedgerRows(rows, { ...base, type: "header" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, minuteFrom: 91, minuteTo: 120 }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, minuteFrom: 1, minuteTo: 90 }, { country }).length, 3);
  assert.equal(filterLedgerRows(rows, { ...base, q: "barcelona" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, q: "atletico" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, q: "copa" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, q: "benzema" }, { country }).length, 0);
  assert.equal(filterLedgerRows(rows, { ...base, assistedBy: "Angel Di Maria" }, { country }).length, 1);
  assert.equal(filterLedgerRows(rows, { ...base, opponent: "Spain", venue: "away", type: "penalty", team: "Portugal" }, { country, basis: "np" }).length, 0);
  assert.equal(filterLedgerRows(rows, { ...base, opponent: "Spain", venue: "away", type: "penalty", team: "Portugal" }, { country }).length, 1);
});
