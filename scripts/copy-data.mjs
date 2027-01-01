import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { LEGENDS } from "../lib/legends.ts";
import { serializeLedgerQuery } from "../lib/ledger-query.mjs";
import { buildOpponentCatalog } from "../lib/opponents.mjs";
import { bucketPath, BUCKET_KINDS, BUCKET_NAME, bucketTitle, loadBuckets } from "../lib/goal-details.ts";
import { loadMatchPages, scoreText } from "../lib/match-pages.ts";
import { loadPeriods, periodPath } from "../lib/periods.ts";
import { loadQuizzes } from "../lib/quizzes.ts";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "data", "generated");
const target = join(root, "public", "data");
// Only the files the browser fetches at run time are published under /data/.
// Everything else is bundled at build time and stays out of the export.
const RUNTIME = ["goals-ronaldo.json", "goals-messi.json", "assists-ronaldo.json", "assists-messi.json"];
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const name of RUNTIME) cpSync(join(source, name), join(target, name));

const read = (name) => JSON.parse(readFileSync(join(source, name), "utf8"));
const hits = [
  ["The ledger", "Home", "/"],
  ["Goals, Cristiano Ronaldo", "Goal log", "/goals/ronaldo/"],
  ["Goals, Lionel Messi", "Goal log", "/goals/messi/"],
  ["Assists, Cristiano Ronaldo", "Assist log", "/assists/ronaldo/"],
  ["Assists, Lionel Messi", "Assist log", "/assists/messi/"],
  ["Compare", "Same cut, both players", "/compare/"],
  ["Season by season", "Every season and calendar year", "/seasons/"],
  ["Goals by", "Goalkeeper, stadium, city, country, manager and shirt number", "/goals-by/"],
  ["Points won", "League and group points his goals were worth", "/points-won/"],
  ["Penalties", "Conversion, misses and shoot-outs", "/penalties/"],
  ["Yellow and red cards", "Bookings and sendings-off", "/discipline/"],
  ["Matches, Cristiano Ronaldo", "Every senior game", "/matches/ronaldo/"],
  ["Matches, Lionel Messi", "Every senior game", "/matches/messi/"],
  ["Goal bingo", "Every minute and every calendar date", "/bingo/"],
  ["Quizzes", "Name them all, against the clock", "/quiz/"],
  ["Race", "How the totals grew", "/race/"],
  ["Same-age race", "Goals by age in years and days", "/race/#same-age"],
  ["Milestones", "Goals, trophies, Ballons d'Or and debuts", "/milestones/"],
  ["Road to 1,000", "Projection in matches", "/road-to-1000/"],
  ["Head to head", "Meetings", "/head-to-head/"],
  ["Anatomy", "How the goals were scored", "/anatomy/"],
  ["Big games", "Finals and knockouts", "/big-games/"],
  ["Multi-goal games", "Braces and hat-tricks", "/multi-goal-games/"],
  ["Charts", "By age, year and competition", "/charts/"],
  ["Trophies", "Team honours", "/trophies/"],
  ["Records", "Wikipedia record lines", "/records/"],
  ["Honours", "Individual awards", "/honours/"],
  ["Claims vs facts", "Verdicts", "/claims/"],
  ["Share cards", "Cards with a source line", "/cards/"],
  ["Methodology", "Sources", "/sources/"],
  ["Legends", "All-time greats, side by side", "/legends/"],
].map(([label, hint, href]) => ({ label, hint, href, rank: 0 }));

hits.push(
  { label: "Cristiano Ronaldo", hint: "Profile", href: "/profile/ronaldo/", rank: 1 },
  { label: "Lionel Messi", hint: "Profile", href: "/profile/messi/", keys: "leo", rank: 1 },
  ...LEGENDS.map((legend) => ({
    label: legend.name,
    hint: `Legend profile · ${legend.country} · ${legend.era}`,
    href: `/profile/${legend.id}/`,
    keys: `${legend.short} ${legend.fullName}`,
    rank: 1,
  })),
);

const NAME = { ronaldo: "Ronaldo", messi: "Messi" };
const CLASICO = new Set(["FC Barcelona", "Real Madrid"]);
// Words worth matching that the visible label and hint leave out.
const extraWords = (row) => [
  row.season,
  row.team,
  /^\d*$/.test(row.round ?? "") ? "" : row.round,
  row.type_simple === "penalty" ? "penalty" : "",
  row.type_simple === "free_kick" ? "free kick" : "",
  row.type_simple === "header" ? "header" : "",
  CLASICO.has(row.team) && CLASICO.has(row.opponent) ? "clasico" : "",
].filter(Boolean).join(" ");

for (const player of ["ronaldo", "messi"]) {
  const goals = read(`goals-${player}.json`);
  // Goal rows are already in date order, so the top-level position is the
  // career number used by /goal/<player>-<n>/.
  let career = 0;
  goals.forEach((row) => {
    if (row.scope !== "top_level") return;
    career += 1;
    hits.push({
      label: `${NAME[player]} goal ${career} vs ${row.opponent}`,
      hint: `${row.date} · ${row.minute} · ${row.competition}`,
      href: `/goal/${player}-${career}/`,
      keys: extraWords(row),
      rank: 3,
    });
  });
  const assists = read(`assists-${player}.json`);
  assists.forEach((row) => {
    if (row.scope !== "top_level") return;
    hits.push({
      label: `${NAME[player]} assist vs ${row.opponent}`,
      hint: `${row.date} · ${row.scorer || "scorer not named"} · ${row.competition}`,
      // The log has no page per assist, so open it filtered down to this one.
      href: `/assists/${player}/${serializeLedgerQuery({
        season: row.season, team: row.team, opponent: row.opponent, competition: row.competition, scorer: row.scorer_status === "named" ? row.scorer : "",
      })}`,
      keys: extraWords(row),
      rank: 3,
    });
  });
}

for (const player of ["ronaldo", "messi"]) {
  for (const page of loadMatchPages()[player]) {
    hits.push({
      label: `${NAME[player]} match vs ${page.log.opponent}`,
      hint: `${page.log.date} · ${scoreText(page.log)} · ${page.log.competition}`,
      href: `/match/${page.slug}/`,
      keys: page.log.team,
      rank: 3,
    });
  }
}

for (const quiz of loadQuizzes()) {
  hits.push({ label: `Quiz, ${quiz.title}`, hint: `Name the ${quiz.answers.length} ${quiz.ask}`, href: `/quiz/${quiz.slug}/`, keys: "game trivia", rank: 2 });
}

const tally = (side) => (side.matches ? `${side.goals} G, ${side.assists} A` : "not yet playing");
for (const period of Object.values(loadPeriods()).flat().reverse()) {
  hits.push({
    label: period.kind === "season" ? `${period.label} season` : `${period.label} calendar year`,
    hint: `Ronaldo ${tally(period.sides.ronaldo)} · Messi ${tally(period.sides.messi)}`,
    href: `${periodPath(period)}/`,
    keys: "goals assists",
    rank: 1,
  });
}

// Names readers may search for that the page does not show.
const KNOWN_AS = { "Yassine Bounou": "bono", "Carlos Kameni": "idriss", Fabricio: "fabri" };
for (const kind of BUCKET_KINDS) {
  hits.push({ label: `Goals by ${BUCKET_NAME[kind].toLowerCase()}`, hint: "Ronaldo and Messi", href: `/goals-by/${kind}/`, rank: 0 });
  for (const bucket of loadBuckets()[kind]) {
    if (bucket.total < 2) continue;
    hits.push({
      label: bucketTitle(bucket),
      hint: `${BUCKET_NAME[kind]} · Ronaldo ${bucket.goals.ronaldo.length} · Messi ${bucket.goals.messi.length}`,
      href: `${bucketPath(bucket)}/`,
      keys: KNOWN_AS[bucket.name] ?? "",
      rank: 2,
    });
  }
}

const records = read("records.json");
for (const [player, pack] of Object.entries(records.players || {})) {
  for (const item of pack.items || []) {
    if (!item.text) continue;
    hits.push({ label: String(item.text).slice(0, 160), hint: `Record · ${player} · ${item.section || ""}`, href: "/records/", rank: 3 });
  }
}

const catalog = buildOpponentCatalog({
  ronaldoGoals: read("goals-ronaldo.json"),
  messiGoals: read("goals-messi.json"),
  ronaldoAssists: read("assists-ronaldo.json"),
  messiAssists: read("assists-messi.json"),
});
hits.push({ label: "Opponents", hint: "Goals, assists and the record against each side", href: "/opponents/", rank: 0 });
for (const row of catalog.opponents) {
  hits.push({
    label: row.name,
    hint: `Opponent · Ronaldo ${row.ronaldo.goals} · Messi ${row.messi.goals}`,
    href: `/opponents/${row.slug}/`,
    rank: 1,
  });
}

writeFileSync(join(target, "search-index.json"), JSON.stringify(hits));
