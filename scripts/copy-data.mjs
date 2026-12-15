import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { buildOpponentCatalog } from "../lib/opponents.mjs";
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
].map(([label, hint, href]) => ({ label, hint, href }));

function pageOf(rows, index) {
  const top = rows.filter((row) => row.scope === "top_level");
  const at = top.findIndex((row) => row.id === rows[index].id);
  if (at < 0) return 1;
  return Math.floor(at / 50) + 1;
}

for (const player of ["ronaldo", "messi"]) {
  const goals = read(`goals-${player}.json`);
  goals.forEach((row, index) => {
    if (row.scope !== "top_level") return;
    hits.push({
      label: `${player === "ronaldo" ? "Ronaldo" : "Messi"} goal vs ${row.opponent}`,
      hint: `${row.date} · ${row.minute} · ${row.competition}`,
      href: `/goals/${player}/?page=${pageOf(goals, index)}`,
    });
  });
  const assists = read(`assists-${player}.json`);
  assists.forEach((row) => {
    if (row.scope !== "top_level") return;
    hits.push({
      label: `${player === "ronaldo" ? "Ronaldo" : "Messi"} assist vs ${row.opponent}`,
      hint: `${row.date} · ${row.scorer || "scorer not named"} · ${row.competition}`,
      href: `/assists/${player}/`,
    });
  });
}

const records = read("records.json");
for (const [player, pack] of Object.entries(records.players || {})) {
  for (const item of pack.items || []) {
    if (!item.text) continue;
    hits.push({ label: String(item.text).slice(0, 160), hint: `Record · ${player} · ${item.section || ""}`, href: "/records/" });
  }
}

const catalog = buildOpponentCatalog({
  ronaldoGoals: read("goals-ronaldo.json"),
  messiGoals: read("goals-messi.json"),
  ronaldoAssists: read("assists-ronaldo.json"),
  messiAssists: read("assists-messi.json"),
});
hits.push({ label: "Opponents", hint: "Goals, assists and the record against each side", href: "/opponents/" });
for (const row of catalog.opponents) {
  hits.push({
    label: row.name,
    hint: `Opponent · Ronaldo ${row.ronaldo.goals} · Messi ${row.messi.goals}`,
    href: `/opponents/${row.slug}/`,
  });
}

writeFileSync(join(target, "search-index.json"), JSON.stringify(hits));
