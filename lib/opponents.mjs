/**
 * Opponent names are the Transfermarkt strings in the committed logs.
 *
 * Identity:
 * - Unicode NFC, then internal whitespace collapsed to a single space.
 * - No manual alias list. The committed logs have one spelling per team:
 *   no case, accent, or punctuation duplicates, and no club that appears
 *   both with and without an FC/CF suffix.
 * - Youth, Olympic, B and historical names stay separate. Netherlands U17
 *   is not the Netherlands. RCD Espanyol B is not RCD Espanyol Barcelona.
 *   "AD Ceuta (- 2012)" stays as written.
 *
 * Counts (top-level rows only, the same cut as the rest of the site):
 * - Goals are goal-log rows. Assists are assist-log rows.
 * - An appearance is one match_id in either log. Two goals in a match are
 *   one appearance. Matches with neither a goal nor an assist are not in
 *   the committed files, so appearances and the record are partial.
 * - The result is the goal log's final score, which is home:away. Venue H
 *   means his team is the first number. AET uses that score. "on pens" has
 *   no open-play score, so the shoot-out winner is the result. Assist-only
 *   matches have no score and stay unrecorded. Venue other than H or A
 *   stays unrecorded.
 */

import { fold } from "./ledger-query.mjs";

export function normaliseOpponent(name) {
  return (name || "").normalize("NFC").replace(/\s+/g, " ").trim();
}

export function opponentSlug(name) {
  const folded = normaliseOpponent(name).normalize("NFD").replace(/\p{M}/gu, "");
  const slug = folded.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "team";
}

export function scoreLabel(finalScore) {
  if (!finalScore) return null;
  const match = String(finalScore).match(/(\d+)\s*:\s*(\d+)/);
  if (!match) return String(finalScore);
  const base = `${match[1]}–${match[2]}`;
  if (/pen/i.test(finalScore)) return `${base} pens`;
  if (/aet/i.test(finalScore)) return `${base} AET`;
  return base;
}

/** Win, draw, loss, or unknown. Unknown is never guessed into a result. */
export function matchResult(venue, finalScore) {
  if (!finalScore || (venue !== "H" && venue !== "A")) return "unknown";
  const match = String(finalScore).match(/(\d+)\s*:\s*(\d+)/);
  if (!match) return "unknown";
  const home = Number(match[1]);
  const away = Number(match[2]);
  const player = venue === "H" ? home : away;
  const other = venue === "H" ? away : home;
  if (player === other) return /pen/i.test(finalScore) ? "unknown" : "draw";
  return player > other ? "win" : "loss";
}

function emptySide() {
  return { goals: 0, assists: 0, appearances: 0, wins: 0, draws: 0, losses: 0, unknown: 0 };
}

function matchKey(row) {
  if (row.match_id) return String(row.match_id);
  return `${row.date}|${normaliseOpponent(row.opponent)}|${row.competition || ""}|${row.team || ""}`;
}

export function buildOpponentCatalog({
  ronaldoGoals = [],
  messiGoals = [],
  ronaldoAssists = [],
  messiAssists = [],
  careerAppearances = {},
} = {}) {
  const sides = {
    ronaldo: { goals: ronaldoGoals, assists: ronaldoAssists },
    messi: { goals: messiGoals, assists: messiAssists },
  };
  const byName = new Map();

  function bucket(name) {
    const display = normaliseOpponent(name);
    if (!display) return null;
    if (!byName.has(display)) {
      byName.set(display, {
        name: display,
        ronaldo: emptySide(),
        messi: emptySide(),
        _matches: { ronaldo: new Map(), messi: new Map() },
      });
    }
    return byName.get(display);
  }

  for (const player of ["ronaldo", "messi"]) {
    for (const row of sides[player].goals) {
      if (row.scope !== "top_level") continue;
      const entry = bucket(row.opponent);
      if (!entry) continue;
      entry[player].goals += 1;
      const key = matchKey(row);
      const matches = entry._matches[player];
      if (!matches.has(key)) {
        matches.set(key, {
          matchId: row.match_id ? String(row.match_id) : null,
          date: row.date || "",
          season: row.season || null,
          team: row.team || "",
          competition: row.competition || "",
          venue: row.venue || null,
          goals: 0,
          assists: 0,
          result: matchResult(row.venue, row.final_score),
          score: scoreLabel(row.final_score),
        });
      }
      matches.get(key).goals += 1;
    }
    for (const row of sides[player].assists) {
      if (row.scope !== "top_level") continue;
      const entry = bucket(row.opponent);
      if (!entry) continue;
      entry[player].assists += 1;
      const key = matchKey(row);
      const matches = entry._matches[player];
      if (!matches.has(key)) {
        matches.set(key, {
          matchId: row.match_id ? String(row.match_id) : null,
          date: row.date || "",
          season: row.season || null,
          team: row.team || "",
          competition: row.competition || "",
          venue: row.venue || null,
          goals: 0,
          assists: 0,
          result: "unknown",
          score: null,
        });
      }
      matches.get(key).assists += 1;
    }
  }

  const usedSlugs = new Set();
  const opponents = [];
  const matches = {};
  for (const entry of byName.values()) {
    let slug = opponentSlug(entry.name);
    if (usedSlugs.has(slug)) {
      let n = 2;
      while (usedSlugs.has(`${slug}-${n}`)) n += 1;
      slug = `${slug}-${n}`;
    }
    usedSlugs.add(slug);
    for (const player of ["ronaldo", "messi"]) {
      const list = [...entry._matches[player].values()].sort((a, b) => a.date.localeCompare(b.date) || String(a.matchId).localeCompare(String(b.matchId)));
      entry[player].appearances = list.length;
      entry[player].wins = list.filter((match) => match.result === "win").length;
      entry[player].draws = list.filter((match) => match.result === "draw").length;
      entry[player].losses = list.filter((match) => match.result === "loss").length;
      entry[player].unknown = list.filter((match) => match.result === "unknown").length;
      matches[slug] = matches[slug] || { ronaldo: [], messi: [] };
      matches[slug][player] = list;
    }
    const shared = entry.ronaldo.appearances > 0 && entry.messi.appearances > 0;
    opponents.push({
      slug,
      name: entry.name,
      shared,
      ronaldo: entry.ronaldo,
      messi: entry.messi,
    });
  }

  opponents.sort((a, b) => (b.ronaldo.goals + b.messi.goals) - (a.ronaldo.goals + a.messi.goals) || a.name.localeCompare(b.name, "en"));

  const tally = (player, field) => opponents.reduce((sum, row) => sum + row[player][field], 0);
  const coverage = {
    ronaldo: {
      matches: tally("ronaldo", "appearances"),
      appearances: careerAppearances.ronaldo ?? null,
      goals: tally("ronaldo", "goals"),
      assists: tally("ronaldo", "assists"),
    },
    messi: {
      matches: tally("messi", "appearances"),
      appearances: careerAppearances.messi ?? null,
      goals: tally("messi", "goals"),
      assists: tally("messi", "assists"),
    },
    opponents: opponents.length,
    shared: opponents.filter((row) => row.shared).length,
    partial: true,
  };

  return { opponents, matches, coverage };
}

export function filterOpponents(opponents, { q = "", shared = false } = {}) {
  const needle = fold(q.trim());
  return opponents.filter((row) => {
    if (shared && !row.shared) return false;
    if (!needle) return true;
    return fold(row.name).includes(needle);
  });
}

const SORTS = new Set([
  "name",
  "total",
  "ronaldo-goals",
  "messi-goals",
  "ronaldo-assists",
  "messi-assists",
  "ronaldo-appearances",
  "messi-appearances",
]);

export function sortOpponents(opponents, sort = "total", dir = "desc") {
  const key = SORTS.has(sort) ? sort : "total";
  const factor = dir === "asc" ? 1 : -1;
  const value = (row) => {
    if (key === "name") return row.name;
    if (key === "total") return row.ronaldo.goals + row.messi.goals;
    const [player, stat] = key.split("-");
    return row[player][stat];
  };
  return [...opponents].sort((a, b) => {
    const left = value(a);
    const right = value(b);
    if (typeof left === "string" || typeof right === "string") {
      const text = String(left).localeCompare(String(right), "en");
      if (text) return text * (key === "name" ? factor : 1);
    } else if (left !== right) {
      return (left - right) * factor;
    }
    return a.name.localeCompare(b.name, "en");
  });
}

export const OPPONENT_NORMALISATION = "Opponent names are the Transfermarkt strings in the committed goal and assist logs, after Unicode NFC and collapsing repeated spaces. One spelling is one team. The logs were checked for case, accent and punctuation duplicates, and for a club listed both with and without an FC or CF suffix: there were none, so nothing was merged by hand. Youth, Olympic and B teams stay separate from the senior side. A historical name that includes a year, such as AD Ceuta (- 2012), is kept as written.";

export const OPPONENT_COVERAGE = "Appearances are distinct top-level matches in the goal log or the assist log. A match with two goals counts once. Matches with neither a goal nor an assist are not in the committed data, so the appearance and the win–draw–loss line are partial against the career appearance totals. The result is the goal log’s final score, home:away. Venue H means his team is the first number. Extra time uses that score. A penalty shoot-out has no open-play score in the file, so the shoot-out winner is the result. An assist-only match has no score and is left unrecorded. Youth and reserve rows are outside this list.";
