import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildCalendar,
  buildOnThisDay,
  classifyGoal,
  currentRun,
  gameStateSplit,
  GAME_STATES,
  goalMilestones,
  goalsOnDay,
  londonDay,
  ordinal,
  longestRun,
  playerRuns,
  seniorGoals,
  shadeLevel,
  type GoalRow,
  type MatchRow,
} from "../lib/goal-stats.ts";
import { buildGoalPages, findGoalPage, scoreLine, videoIndex } from "../lib/goal-pages.ts";

const read = (name: string) => JSON.parse(readFileSync(`data/generated/${name}`, "utf8"));
const goals = { ronaldo: read("goals-ronaldo.json") as GoalRow[], messi: read("goals-messi.json") as GoalRow[] };
const assists = { ronaldo: read("assists-ronaldo.json"), messi: read("assists-messi.json") };
const compare = read("compare-index.json");
const summary = read("summary.json");

const g = (venue: string | null, at: string | null, final: string | null = null) => ({ venue, at_score: at, final_score: final });

test("at_score is the score after the goal in home:away order", () => {
  assert.equal(classifyGoal(g("H", "1:0", "2:0")).state, "opener");
  assert.equal(classifyGoal(g("A", "0:1", "0:2")).state, "opener");
  assert.deepEqual(classifyGoal(g("A", "0:1")).before, { own: 0, opp: 0 });
  assert.equal(classifyGoal(g("A", "1:1", "2:3")).state, "equaliser");
  assert.equal(classifyGoal(g("H", "2:1", "2:1")).state, "go_ahead");
  assert.equal(classifyGoal(g("A", "2:3", "2:3")).state, "go_ahead");
  assert.equal(classifyGoal(g("H", "2:0", "3:0")).state, "lead_to_two");
  assert.equal(classifyGoal(g("H", "3:1", "3:1")).state, "lead_to_two");
  assert.equal(classifyGoal(g("H", "3:0", "5:0")).state, "two_plus");
  assert.equal(classifyGoal(g("A", "0:5", "0:5")).state, "two_plus");
  assert.equal(classifyGoal(g("A", "3:1", "3:1")).state, "pull_back");
  assert.equal(classifyGoal(g("H", "1:3", "1:3")).state, "pull_back");
});

test("scores that cannot be read are unknown, with a reason", () => {
  for (const goal of [g(null, "1:0"), g("H", null), g("H", ""), g("H", "0:1"), g("A", "2:0", "0:3"), g("H", "3:0", "2:0")]) {
    const result = classifyGoal(goal);
    assert.equal(result.state, "unknown");
    assert.ok(result.reason);
  }
  // A shoot-out total is not compared with the running score.
  assert.equal(classifyGoal(g("H", "1:0", "7:5 on pens")).state, "opener");
  assert.equal(classifyGoal(g("H", "3:2", "3:2 AET")).state, "go_ahead");
});

test("famous goals read correctly from the data", () => {
  const find = (player: "ronaldo" | "messi", date: string, minute: string) => {
    const row = goals[player].find((goal) => goal.date === date && goal.minute === minute);
    assert.ok(row, `${player} ${date} ${minute}`);
    return classifyGoal(row);
  };
  // Real Madrid 2–3 Barcelona: Messi's 90'+2 winner from 2–2.
  const clasico = find("messi", "2017-04-23", "90'+2");
  assert.equal(clasico.state, "go_ahead");
  assert.equal(clasico.beforeHomeAway, "2–2");
  assert.equal(clasico.afterHomeAway, "2–3");
  // Portugal 3–3 Spain: Ronaldo's 88' free kick levels it.
  assert.equal(find("ronaldo", "2018-06-15", "88'").state, "equaliser");
  assert.equal(find("ronaldo", "2018-06-15", "4'").state, "opener");
  // Barcelona 1–2 Real Madrid, 2012: Ronaldo's 73' winner from 1–1, away.
  assert.equal(find("ronaldo", "2012-04-21", "73'").state, "go_ahead");
  // Messi's first goal, 1 May 2005, made it 2–0.
  assert.equal(find("messi", "2005-05-01", "90'+1").state, "lead_to_two");
});

test("game-state split adds up to each top-level total", () => {
  for (const player of ["ronaldo", "messi"] as const) {
    const senior = seniorGoals(goals[player]);
    const split = gameStateSplit(senior);
    const sum = GAME_STATES.reduce((total, state) => total + split.counts[state], 0);
    assert.equal(split.total, summary.players[player].goals_top_level);
    assert.equal(sum, split.total);
    assert.ok(split.counts.unknown <= 5, `${player} unknown share stays small`);
  }
});

test("senior goals are numbered in date order, matching the ledger", () => {
  const senior = seniorGoals(goals.ronaldo);
  assert.equal(senior[0].career, 1);
  assert.equal(senior.at(-1)?.career, senior.length);
  for (let index = 1; index < senior.length; index += 1) assert.ok(senior[index - 1].date <= senior[index].date);
  const fileOrder = goals.ronaldo.filter((goal) => goal.scope === "top_level").map((goal) => goal.id);
  assert.deepEqual(senior.map((goal) => goal.id), fileOrder);
});

test("longest run keeps the earlier of two equal runs; current run reads the tail", () => {
  const flags = [1, 1, 0, 1, 1, 0, 0, 0, 1].map(Boolean);
  assert.deepEqual(longestRun(flags, (x) => x), { length: 2, start: 0, end: 1 });
  assert.deepEqual(longestRun(flags, (x) => !x), { length: 3, start: 5, end: 7 });
  assert.deepEqual(currentRun(flags, (x) => x), { length: 1, start: 8, end: 8 });
  assert.equal(currentRun(flags, (x) => !x), null);
  assert.equal(longestRun([], () => true), null);
});

test("player runs: scoring, drought and goal-or-assist runs over sorted matches", () => {
  const match = (date: string, goals: number, assists: number, country = false): MatchRow => ({ date, goals, assists, competition: country ? "Friendly" : "League", country, season: "20/21" });
  const rows = [
    match("2020-01-05", 0, 1),
    match("2020-01-01", 1, 0),
    match("2020-01-09", 2, 0, true),
    match("2020-01-12", 1, 0),
    match("2020-01-15", 0, 0),
    match("2020-01-19", 0, 0),
  ];
  const logs: GoalRow[] = [
    { id: "x-1", number: 1, date: "2020-01-01", team: "Club", opponent: "A", venue: "H", competition: "League", scope: "top_level", minute: "1'", at_score: "1:0", final_score: "1:0" },
  ];
  const runs = playerRuns(rows, logs, [], "Nation");
  assert.equal(runs.matches, 6);
  assert.equal(runs.longest.scoring?.length, 2);
  assert.equal(runs.longest.scoring?.startDate, "2020-01-09");
  assert.deepEqual(runs.longest.scoring?.teams, ["Nation", "Club"]);
  assert.equal(runs.longest.involvement?.length, 4);
  assert.equal(runs.longest.involvement?.startDate, "2020-01-01");
  assert.equal(runs.longest.drought?.length, 2);
  assert.equal(runs.longest.drought?.endDate, "2020-01-19");
  assert.equal(runs.current.drought?.length, 2);
  assert.equal(runs.current.scoring, null);
});

test("runs on the real data apply the same rules to both players", () => {
  for (const player of ["ronaldo", "messi"] as const) {
    const runs = playerRuns(compare.players[player], goals[player], assists[player], player === "ronaldo" ? "Portugal" : "Argentina");
    assert.equal(runs.matches, compare.players[player].length);
    const scoring = runs.longest.scoring;
    assert.ok(scoring && scoring.length >= 5);
    assert.ok(scoring.goals >= scoring.length, "every match in a scoring run has a goal");
    assert.equal(runs.longest.drought?.goals, 0);
    assert.ok((runs.longest.involvement?.length ?? 0) >= scoring.length);
  }
});

test("calendar keeps one cell per match with goals and assists", () => {
  const calendar = buildCalendar("messi", compare.players.messi, goals.messi, assists.messi as never, "Argentina");
  assert.equal(calendar.cells.length, compare.players.messi.length);
  assert.equal(calendar.cells.reduce((sum, cell) => sum + cell[1], 0), summary.players.messi.goals_top_level);
  assert.equal(shadeLevel(0, 0), 0);
  assert.equal(shadeLevel(2, 1), 3);
  assert.equal(shadeLevel(4, 3), 4);
});

test("on-this-day index groups goals by month-day, Ronaldo first", () => {
  const index = buildOnThisDay(goals);
  const total = Object.values(index).reduce((sum, rows) => sum + rows.length, 0);
  assert.equal(total, summary.players.ronaldo.goals_top_level + summary.players.messi.goals_top_level);
  for (const [key, rows] of Object.entries(index)) {
    assert.match(key, /^\d{2}-\d{2}$/);
    const firstMessi = rows.findIndex((row) => row[0] === "messi");
    if (firstMessi >= 0) assert.ok(rows.slice(firstMessi).every((row) => row[0] === "messi"));
  }
  const sample = index["04-23"].find((row) => row[0] === "messi" && row[2] === 2017);
  assert.ok(sample);
  assert.equal(sample[3], "Real Madrid");
  assert.equal(goalsOnDay(index, "04-23", 2017).some((row) => row[2] === 2017), false);
  assert.equal(goalsOnDay(index, "04-23", 2018).some((row) => row[2] === 2017), true);
  assert.deepEqual(goalsOnDay(index, "02-30", 2030), []);
});

test("today is read in UK time", () => {
  assert.deepEqual(londonDay(new Date("2026-06-30T23:30:00Z")), { key: "07-01", year: 2026 });
  assert.deepEqual(londonDay(new Date("2026-12-31T23:30:00Z")), { key: "12-31", year: 2026 });
  assert.deepEqual(londonDay(new Date("2026-12-31T23:59:59Z")), { key: "12-31", year: 2026 });
  assert.deepEqual(londonDay(new Date("2027-01-01T00:00:01Z")), { key: "01-01", year: 2027 });
});

test("milestones: first, every hundredth, first per team and the latest", () => {
  const senior = seniorGoals(goals.messi);
  const tags = goalMilestones(senior);
  assert.deepEqual(tags.get(1)?.map((tag) => tag.kind).sort(), ["first", "team-first"]);
  assert.equal(tags.get(500)?.[0].label, "500th career goal");
  assert.ok(tags.get(senior.length)?.some((tag) => tag.kind === "latest"));
  const teams = new Set(senior.map((goal) => goal.team));
  const teamFirsts = [...tags.values()].flat().filter((tag) => tag.kind === "team-first");
  assert.equal(teamFirsts.length, teams.size);
});

test("goal pages: stable ids, neighbours, and only verified videos", () => {
  const page = findGoalPage("ronaldo-1");
  assert.ok(page);
  assert.equal(page.prev, null);
  assert.equal(page.next, 2);
  assert.equal(findGoalPage("ronaldo-0"), null);
  assert.equal(findGoalPage("pele-1"), null);
  const last = findGoalPage(`messi-${summary.players.messi.goals_top_level}`);
  assert.ok(last && last.next === null && last.milestones.some((tag) => tag.kind === "latest"));

  const videos = videoIndex([
    { player: "messi", match_id: "1", kind: "goal", status: "video", video_url: "https://www.youtube.com/watch?v=abc", label: "Match highlights", source_chip: "Club", source_tier: 1, source_tier_label: null, video_title: null, evidence: null, access_note: null },
    { player: "messi", match_id: "2", kind: "goal", status: "none", video_url: null, label: null, source_chip: null, source_tier: null, source_tier_label: null, video_title: null, evidence: null, access_note: null },
    { player: "messi", match_id: "3", kind: "goal", status: "video", video_url: "https://www.youtube.com/results?search_query=messi", label: null, source_chip: null, source_tier: null, source_tier_label: null, video_title: null, evidence: null, access_note: null },
    { player: "messi", match_id: "4", kind: "assist", status: "video", video_url: "https://www.youtube.com/watch?v=def", label: null, source_chip: null, source_tier: null, source_tier_label: null, video_title: null, evidence: null, access_note: null },
  ]);
  assert.deepEqual([...videos.keys()], ["messi|1"]);

  const row: GoalRow = { id: "m-1", number: 1, date: "2017-04-23", team: "FC Barcelona", opponent: "Real Madrid", venue: "A", competition: "LaLiga", scope: "top_level", minute: "90'+2", at_score: "2:3", final_score: "2:3", match_id: "1" };
  const [built] = buildGoalPages("messi", [row], videos);
  assert.equal(built.slug, "messi-1");
  assert.equal(built.video?.url, "https://www.youtube.com/watch?v=abc");
  assert.equal(scoreLine(built, "before"), "Real Madrid 2–2 FC Barcelona");
  assert.equal(scoreLine(built, "after"), "Real Madrid 2–3 FC Barcelona");
  const [noVideo] = buildGoalPages("messi", [{ ...row, match_id: "2" }], videos);
  assert.equal(noVideo.video, null);
});

test("ordinal suffixes", () => {
  const cases: [number, string][] = [[1, "1st"], [2, "2nd"], [3, "3rd"], [4, "4th"], [9, "9th"], [10, "10th"], [11, "11th"], [12, "12th"], [13, "13th"], [14, "14th"], [21, "21st"], [22, "22nd"], [23, "23rd"], [100, "100th"], [101, "101st"], [111, "111th"], [112, "112th"], [113, "113th"], [500, "500th"], [991, "991st"], [1002, "1002nd"]];
  for (const [n, expected] of cases) assert.equal(ordinal(n), expected);
});
