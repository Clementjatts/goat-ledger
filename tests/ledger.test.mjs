import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const summary = JSON.parse(readFileSync("data/generated/summary.json", "utf8"));
const goals = JSON.parse(readFileSync("data/generated/goals-ronaldo.json", "utf8"));

// The data refreshes on a schedule, so these checks follow the committed logs
// rather than pinning one day's numbers. The floors are the 14 December 2026
// figures: a refresh may add goals, never lose them.
const FLOORS = {
  ronaldo: { goals: 989, assists: 320, appearances: 1349 },
  messi: { goals: 937, assists: 468, appearances: 1187 },
};

test("headline totals match the committed logs and never fall", () => {
  for (const player of ["ronaldo", "messi"]) {
    const block = summary.players[player];
    const goalLog = JSON.parse(readFileSync(`data/generated/goals-${player}.json`, "utf8"));
    const assistLog = JSON.parse(readFileSync(`data/generated/assists-${player}.json`, "utf8"));
    assert.equal(block.goals_top_level, goalLog.filter((row) => row.scope === "top_level").length, player);
    assert.equal(block.assists_top_level, assistLog.filter((row) => row.scope === "top_level").length, player);
    assert.ok(block.goals_top_level >= FLOORS[player].goals, `${player} goals fell`);
    assert.ok(block.assists_top_level >= FLOORS[player].assists, `${player} assists fell`);
    assert.ok(block.appearances_top_level >= FLOORS[player].appearances, `${player} appearances fell`);
  }
});

test("both players expose the same summary fields", () => {
  const ronaldo = Object.keys(summary.players.ronaldo).sort();
  const messi = Object.keys(summary.players.messi).sort();
  assert.deepEqual(ronaldo, messi);
});

const videoLinks = JSON.parse(readFileSync("data/video-links.json", "utf8"));
const goalLogs = {
  ronaldo: goals,
  messi: JSON.parse(readFileSync("data/generated/goals-messi.json", "utf8")),
};
const assistLogs = {
  ronaldo: JSON.parse(readFileSync("data/generated/assists-ronaldo.json", "utf8")),
  messi: JSON.parse(readFileSync("data/generated/assists-messi.json", "utf8")),
};
const multiGames = JSON.parse(readFileSync("data/generated/multi-goal-games.json", "utf8"));
const hatTricks = JSON.parse(readFileSync("data/generated/hat-tricks.json", "utf8"));
const ALLOWED_HOSTS = new Set(["www.youtube.com", "www.premierleague.com", "www.dailymotion.com", "footballia.eu"]);

function allWatchRows() {
  return [
    ...goalLogs.ronaldo,
    ...goalLogs.messi,
    ...assistLogs.ronaldo,
    ...assistLogs.messi,
    ...multiGames,
    ...hatTricks,
  ];
}

test("watch links are verified videos or an explicit no-video state", () => {
  const rows = allWatchRows();
  assert.ok(rows.length > 1000);
  const datesByUrl = new Map();
  for (const row of rows) {
    const watch = row.watch;
    assert.ok(watch.kind === "video" || watch.kind === "none", watch.kind);
    const url = watch.url == null ? "" : String(watch.url);
    assert.equal(url.includes("search_query"), false);
    assert.equal(url.includes("results?search_query"), false);
    if (watch.kind === "none") {
      assert.equal(watch.url, null);
      assert.equal(watch.label, "No verified video");
      continue;
    }
    const parsed = new URL(url);
    assert.equal(parsed.protocol, "https:");
    assert.ok(ALLOWED_HOSTS.has(parsed.host), parsed.host);
    assert.ok(watch.chip);
    assert.ok(watch.tier);
    assert.ok(watch.tier_label);
    const seen = datesByUrl.get(url);
    if (seen && seen !== row.date) {
      assert.fail(`${url} is used on ${seen} and ${row.date}`);
    }
    datesByUrl.set(url, row.date);
  }
  const fieldList = (row) => Object.keys(row.watch).sort();
  assert.deepEqual(fieldList(goalLogs.ronaldo[0]), fieldList(goalLogs.messi[0]));
  assert.deepEqual(fieldList(goalLogs.ronaldo[0]), fieldList(assistLogs.ronaldo[0]));
  assert.deepEqual(fieldList(assistLogs.ronaldo[0]), fieldList(assistLogs.messi[0]));
});

test("video coverage matches the committed links and stays partial", () => {
  const coverage = summary.video_coverage;
  assert.deepEqual(Object.keys(coverage).sort(), ["messi", "ronaldo"]);
  assert.deepEqual(Object.keys(coverage.ronaldo).sort(), Object.keys(coverage.messi).sort());
  // Verified-video floors as of 17 December 2026. New matches arrive as "No verified video".
  const floors = { ronaldo: { video: 924, total: 957 }, messi: { video: 991, total: 1014 } };
  for (const player of ["ronaldo", "messi"]) {
    const own = videoLinks.links.filter((row) => row.player === player);
    const videos = own.filter((row) => row.status === "video");
    const block = coverage[player];
    assert.equal(block.video, videos.length);
    assert.equal(block.none, own.length - videos.length);
    assert.equal(block.total, own.length);
    assert.ok(block.video >= floors[player].video, `${player} lost verified videos`);
    assert.ok(block.total >= floors[player].total, `${player} lost link records`);
    assert.equal(block.partial, true);
    const share = block.video / block.total;
    assert.ok(share >= 0.8 && share < 1, share);
    for (const row of [...goalLogs[player], ...assistLogs[player]]) {
      if (row.watch.kind !== "video") continue;
      assert.ok(videos.some((link) => link.video_url === row.watch.url));
    }
  }
  assert.equal(/youtube search/i.test(summary.definition.watch), false);
  assert.match(summary.definition.watch, /No verified video/);
});

test("top-level goals carry a sourced shot distance", () => {
  const { goals: records } = JSON.parse(readFileSync("data/generated/goal-distances.json", "utf8"));
  const keys = records.map((row) => [row.player, row.match_id, row.goal_in_match].join("|"));
  assert.equal(new Set(keys).size, keys.length, "a goal has two distance records");
  for (const player of ["ronaldo", "messi"]) {
    const senior = goalLogs[player].filter((row) => row.scope === "top_level");
    const measured = senior.filter((row) => row.distance_m !== null);
    // A goal from the last day or two can arrive before the source lists it.
    assert.ok(measured.length / senior.length >= 0.98, `${player}: ${measured.length} of ${senior.length}`);
    for (const row of measured) {
      assert.ok(row.distance_m > 0 && row.distance_m < 70, `${row.id}: ${row.distance_m}`);
      assert.ok(["statsbomb", "penalty", "messivsronaldo"].includes(row.distance_source), row.id);
      if (row.type_simple === "penalty") {
        assert.deepEqual([row.distance_m, row.shot_x, row.shot_y], [11, 108, 40], row.id);
      } else {
        const fromPosition = Math.hypot(120 - row.shot_x, 40 - row.shot_y) * 0.9144;
        assert.ok(Math.abs(fromPosition - row.distance_m) <= 0.16, `${row.id}: ${row.distance_m} m, position says ${fromPosition}`);
      }
    }
    assert.ok(goalLogs[player].every((row) => row.scope === "top_level" || (row.distance_m === null && row.shot_x === null)));
  }
  // Two well-known goals, to catch a join that slips by one.
  const find = (player, date) => goalLogs[player].filter((row) => row.date === date).map((row) => row.distance_m);
  assert.ok(find("ronaldo", "2009-05-05").includes(36.1), "Arsenal free kick, 2009");
  assert.ok(find("messi", "2011-02-20").includes(6.2), "Athletic Bilbao, 2011");
});

test("a count of one uses the singular", { skip: !existsSync("out") && "needs the static export: run npm run build first" }, () => {
  const pattern = /\b1 (goals|assists|matches|meetings|apps|appearances|hat-tricks|trophies|wins|draws|penalties)\b/;
  const hits = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        walk(path);
        continue;
      }
      if (!/\.(html|txt|js|json|css|mjs)$/.test(name)) continue;
      const text = readFileSync(path, "utf8");
      if (pattern.test(text)) hits.push(path);
    }
  };
  walk("out");
  assert.deepEqual(hits, []);
});

test("the December goal is in the log", () => {
  const hit = goals.find((row) => row.date === "2026-12-12" && row.minute === "58'");
  assert.ok(hit);
  assert.equal(hit.opponent, "Al-Shabab FC");
  assert.equal(hit.scope, "top_level");
  assert.equal(hit.assisted_by, "João Félix");
});
