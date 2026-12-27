// Decides whether a typed guess names one of a quiz's answers. Pure, so the browser and the tests share it.

export type AnswerKind = "person" | "team" | "country";
export type Keys = { full: string[]; part: string[] };
export type Verdict = { kind: "hit"; index: number } | { kind: "vague" } | { kind: "miss" };

const LETTERS: Record<string, string> = { ø: "o", ł: "l", ß: "ss", æ: "ae", ı: "i", đ: "d", ð: "d" };

/** Lower case, no accents, no punctuation. "Eto'o" is "etoo" and "Al-Nassr" is "al nassr". */
export function fold(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[øłßæıđð]/g, (letter) => LETTERS[letter])
    .replace(/['’.]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Other names people use. `only` replaces the parts worked out from the name. */
const ALIASES: Record<string, { also: string[]; only?: true }> = {
  "Alex Ferguson": { also: ["sir alex", "fergie"] },
  "Antonio Rodríguez Martínez": { also: ["tono"] },
  "Atlético de Madrid": { also: ["atleti", "atletico madrid"] },
  "Czech Republic": { also: ["czechia"] },
  "Daniel Carvajal": { also: ["dani carvajal"] },
  "Deportivo A Coruña": { also: ["depor", "la coruna", "deportivo la coruna", "deportivo de la coruna"] },
  "FC Barcelona": { also: ["barca"] },
  "FC Bayern Munich": { also: ["bayern munchen"] },
  "Gerardo Martino": { also: ["tata", "tata martino"] },
  "Idriss Kaméni": { also: ["carlos kameni"] },
  "Iván Cuéllar": { also: ["pichu", "pichu cuellar"] },
  "Luiz Felipe Scolari": { also: ["big phil", "felipao", "felipe scolari"] },
  "Netherlands": { also: ["holland", "the netherlands"] },
  "Neymar": { also: ["neymar jr"] },
  "Pedro": { also: ["pedro rodriguez"] },
  "Rafael Benítez": { also: ["rafa benitez", "rafa"] },
  "RCD Espanyol Barcelona": { also: ["espanyol", "rcd espanyol", "espanyol barcelona"], only: true },
  "Roberto Jiménez Gago": { also: ["roberto"] },
  "Rubén Martínez Andrade": { also: ["ruben"] },
  "Saudi Arabia": { also: ["saudi", "ksa"] },
  "Tottenham Hotspur": { also: ["spurs"] },
  "Turkey": { also: ["turkiye"] },
  "United Arab Emirates": { also: ["uae", "emirates"] },
  "United States of America": { also: ["usa", "us", "united states", "america", "the usa"] },
  "Xavi": { also: ["xavi hernandez"] },
  "Zinedine Zidane": { also: ["zizou"] },
};

const CLUB_WORDS = new Set("fc cf cd ca ac as ud sd sc sv rcd rc ssc afc club".split(" "));
// Words that never name a side, a player or a coach on their own.
const TOO_LOOSE = new Set("a al de del da di do dos el la le van von der den ten real city united madrid manchester sporting san santos county town jr".split(" "));

export function answerKeys(name: string, kind: AnswerKind): Keys {
  const own = ALIASES[name];
  const plain = fold(name);
  const words = kind === "team" ? plain.split(" ").filter((word) => !CLUB_WORDS.has(word)) : plain.split(" ");
  const full = new Set([plain, words.join(" "), ...(own?.also ?? [])]);
  const part = new Set<string>();
  if (!own?.only && kind !== "country") {
    for (let from = 0; from < words.length; from += 1) {
      for (let to = from + 1; to <= words.length; to += 1) {
        // A first name alone is too easy, and too often shared.
        if (kind === "person" && from === 0 && to === 1) continue;
        const span = words.slice(from, to);
        if (span.every((word) => TOO_LOOSE.has(word))) continue;
        const text = span.join(" ");
        if (text.length > 2 && !full.has(text)) part.add(text);
      }
    }
  }
  return { full: [...full].filter(Boolean), part: [...part] };
}

/** Edits between two words, a swap of neighbours counting as one. Stops caring above `limit`. */
function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const swap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? before[j - 2] + 1 : Infinity;
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), swap);
    }
    before = last;
    last = row;
  }
  return last[b.length];
}

const allowance = (length: number) => (length < 6 ? 0 : length < 9 ? 1 : 2);

/**
 * A whole name beats part of one. Part of a name shared by two answers is
 * "vague" until only one of them is left to find. Small typing slips are
 * forgiven when `loose` is set, which the page does only on Enter.
 */
export function judge(guess: string, answers: Keys[], found: ReadonlySet<number>, loose: boolean): Verdict {
  const text = fold(guess);
  if (!text) return { kind: "miss" };
  const settle = (hits: number[]): Verdict | null => {
    if (!hits.length) return null;
    const open = hits.filter((index) => !found.has(index));
    if (open.length > 1) return { kind: "vague" };
    return { kind: "hit", index: open[0] ?? hits[0] };
  };
  const where = (test: (keys: Keys) => boolean) => answers.flatMap((keys, index) => (test(keys) ? [index] : []));
  const exact = settle(where((keys) => keys.full.includes(text))) ?? settle(where((keys) => keys.part.includes(text)));
  if (exact || !loose) return exact ?? { kind: "miss" };
  const limit = allowance(text.length);
  for (let slips = 1; slips <= limit; slips += 1) {
    const near = settle(where((keys) => [...keys.full, ...keys.part].some((key) => key.length > 5 && distance(text, key, slips) <= slips)));
    if (near) return near;
  }
  return { kind: "miss" };
}
