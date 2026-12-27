// Build-time model for the "goals by" pages. Server only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { goalSlug, seniorGoals, type GoalRow, type PlayerKey } from "./goal-stats.ts";
import type { PeriodGoal } from "./periods.ts";

export type BucketKind = "goalkeeper" | "stadium" | "city" | "country" | "manager" | "shirt";
export const BUCKET_KINDS: BucketKind[] = ["goalkeeper", "stadium", "city", "country", "manager", "shirt"];
export const BUCKET_NAME: Record<BucketKind, string> = {
  goalkeeper: "Goalkeeper",
  stadium: "Stadium",
  city: "City",
  country: "Country",
  manager: "Manager",
  shirt: "Shirt number",
};

export type Bucket = {
  kind: BucketKind;
  name: string;
  slug: string;
  /** Where a stadium or city is. */
  city: string | null;
  country: string | null;
  total: number;
  goals: Record<PlayerKey, PeriodGoal[]>;
};

type Detail = Record<BucketKind, string | null> & { player: PlayerKey; match_id: string; goal_in_match: number; date: string };

const PLAYERS: PlayerKey[] = ["ronaldo", "messi"];
const DIR = join(process.cwd(), "data/generated");
const read = <T,>(name: string) => JSON.parse(readFileSync(join(DIR, name), "utf8")) as T;

const slugify = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/ø/gi, "o").replace(/ł/gi, "l").replace(/ß/g, "ss").replace(/æ/gi, "ae").replace(/ı/g, "i").replace(/đ/gi, "d")
    .toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

export const bucketPath = (bucket: Pick<Bucket, "kind" | "slug">) => `/goals-by/${bucket.kind}/${bucket.slug}`;

export function bucketTitle(bucket: Pick<Bucket, "kind" | "name">): string {
  if (bucket.kind === "goalkeeper") return `Goals past ${bucket.name}`;
  if (bucket.kind === "stadium") return `Goals at ${bucket.name}`;
  if (bucket.kind === "manager") return `Goals under ${bucket.name}`;
  if (bucket.kind === "shirt") return `Goals in the number ${bucket.name} shirt`;
  return `Goals in ${bucket.name}`;
}

type Model = {
  buckets: Record<BucketKind, Bucket[]>;
  byGoal: Map<string, Partial<Record<BucketKind, Bucket>>>;
  covered: number;
  senior: number;
};
let cache: Model | null = null;

function model(): Model {
  if (cache) return cache;
  const details = new Map(
    read<{ goals: Detail[] }>("goal-details.json").goals.map((row) => [`${row.player}|${row.match_id}|${row.goal_in_match}`, row]),
  );
  const maps = Object.fromEntries(BUCKET_KINDS.map((kind) => [kind, new Map<string, Bucket>()])) as Record<BucketKind, Map<string, Bucket>>;
  const byGoal: Model["byGoal"] = new Map();
  let senior = 0;
  for (const player of PLAYERS) {
    const seen = new Map<string, number>();
    for (const goal of seniorGoals(read<GoalRow[]>(`goals-${player}.json`))) {
      senior += 1;
      const match = String(goal.match_id ?? "");
      const place = (seen.get(match) ?? 0) + 1;
      seen.set(match, place);
      const detail = details.get(`${player}|${match}|${place}`);
      if (!detail) continue;
      const slug = goalSlug(player, goal.career);
      const own: Partial<Record<BucketKind, Bucket>> = {};
      for (const kind of BUCKET_KINDS) {
        const name = detail[kind];
        if (!name) continue;
        const city = kind === "stadium" ? detail.city : null;
        const country = kind === "stadium" || kind === "city" ? detail.country : null;
        const key = [name, city, country].join("|");
        const bucket = maps[kind].get(key) ?? { kind, name, slug: slugify(name), city, country, total: 0, goals: { ronaldo: [], messi: [] } };
        bucket.total += 1;
        bucket.goals[player].push({
          slug,
          career: goal.career,
          date: goal.date,
          opponent: goal.opponent,
          competition: goal.competition,
          minute: goal.minute ?? null,
          penalty: goal.type_simple === "penalty",
        });
        maps[kind].set(key, bucket);
        own[kind] = bucket;
      }
      byGoal.set(slug, own);
    }
  }
  const buckets = {} as Record<BucketKind, Bucket[]>;
  for (const kind of BUCKET_KINDS) {
    const all = [...maps[kind].values()];
    // Two grounds or cities can share a name, so those carry their place too.
    const shared = new Set(all.map((row) => row.slug).filter((slug, at, slugs) => slugs.indexOf(slug) !== at));
    for (const row of all) if (shared.has(row.slug)) row.slug = slugify([row.name, row.city, row.country].filter(Boolean).join(" "));
    buckets[kind] = all.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  }
  cache = { buckets, byGoal, covered: byGoal.size, senior };
  return cache;
}

export const loadBuckets = () => model().buckets;
export const bucketsForGoal = (slug: string) => model().byGoal.get(slug);
/** The page of a ground, manager or shirt, when it has two goals or more. */
export function bucketNamed(kind: BucketKind, name: string | null, city: string | null = null): Bucket | null {
  if (!name) return null;
  const bucket = model().buckets[kind].find((row) => row.name === name && (kind !== "stadium" || row.city === city));
  return bucket && bucket.total > 1 ? bucket : null;
}
export const detailCoverage = () => ({ covered: model().covered, senior: model().senior });
