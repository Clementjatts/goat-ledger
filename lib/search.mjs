import { fold } from "./ledger-query.mjs";

/**
 * A hit is { label, hint, href } plus two optional fields:
 * `keys` holds extra words to match that are not shown, and
 * `rank` sorts pages (0) before people and teams (1), seasons (2) and
 * single goals, assists and records (3) when they match equally well.
 */

const FILLER = new Set(["vs", "v", "versus", "against", "the", "and", "in", "at", "of", "for"]);

// What people type, and the words the ledger uses for it.
const ALIASES = [
  [/\bel clasico\b/g, "clasico"],
  [/\bucl\b/g, "champions league"],
  [/\bepl\b/g, "premier league"],
  [/\bla liga\b/g, "laliga"],
  [/\bman (?:utd|united)\b/g, "manchester united"],
  [/\bman city\b/g, "manchester city"],
  [/\bpsg\b/g, "paris saint-germain"],
  [/\bbarca\b/g, "barcelona"],
  [/\batleti\b/g, "atletico"],
  [/\bcr7\b/g, "ronaldo"],
  [/\bhat[ -]?tricks?\b/g, "hat-trick"],
  // 2011-12, 2011-2012 and 11/12 all mean the 2011/12 season.
  [/\b((?:19|20)\d\d)[/-](?:19|20)?(\d\d)\b/g, "$1/$2"],
  [/(^|\s)(\d\d)\/(\d\d)(?=\s|$)/g, "$120$2/$3"],
];

const clean = (text) => fold(text).replace(/[’']/g, "");

export function searchTokens(query) {
  let text = clean(query).trim();
  for (const [pattern, replacement] of ALIASES) text = text.replace(pattern, replacement);
  const words = text.split(/[\s,.·]+/).filter(Boolean);
  const useful = words.filter((word) => !FILLER.has(word));
  return useful.length ? useful : words;
}

const startsWord = (text, token) => {
  let from = text.indexOf(token);
  while (from !== -1) {
    if (from === 0 || !/[a-z0-9]/.test(text[from - 1])) return true;
    from = text.indexOf(token, from + 1);
  }
  return false;
};

/** Fold once, so each keystroke only compares strings. */
export function prepareSearch(hits) {
  return hits.map((hit) => {
    const label = clean(hit.label);
    return { hit, label, all: `${label} ${clean(hit.hint)} ${clean(hit.keys)}` };
  });
}

/** Every word has to match somewhere, in any order, at the start of a word. */
export function searchHits(prepared, query, limit = 12) {
  const tokens = searchTokens(query);
  if (!tokens.length) return [];
  const phrase = tokens.join(" ");
  const found = [];
  prepared.forEach((entry, order) => {
    if (!tokens.every((token) => startsWord(entry.all, token))) return;
    const inLabel = tokens.filter((token) => startsWord(entry.label, token)).length;
    const score = (entry.label === phrase ? 4 : 0)
      + (entry.label.startsWith(phrase) ? 1 : 0)
      + 3 * (inLabel / tokens.length)
      - (entry.hit.rank ?? 0);
    found.push({ hit: entry.hit, score, order });
  });
  found.sort((a, b) => b.score - a.score || a.order - b.order);
  return found.slice(0, limit).map((row) => row.hit);
}
